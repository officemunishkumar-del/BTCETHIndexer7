import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EthereumRpcService, EthBlock, EthTransaction, EthLog } from './eth-rpc.service';
import { BlockRepository } from '../database/repositories/block.repository';
import { TransactionRepository } from '../database/repositories/transaction.repository';
import { LogRepository } from '../database/repositories/log.repository';
import { AddressRepository } from '../database/repositories/address.repository';
import { IndexerStateRepository } from '../database/repositories/indexer-state.repository';

@Injectable()
export class EthereumIndexer implements OnModuleInit {
    private readonly logger = new Logger(EthereumIndexer.name);
    private isRunning = false;
    private lastProcessedBlock = 0;

    constructor(
        private readonly rpcService: EthereumRpcService,
        private readonly blockRepo: BlockRepository,
        private readonly txRepo: TransactionRepository,
        private readonly logRepo: LogRepository,
        private readonly addressRepo: AddressRepository,
        private readonly stateRepo: IndexerStateRepository,
        private readonly configService: ConfigService,
    ) { }

    async onModuleInit() {
        const state = await this.stateRepo.getOrCreate('ETH');
        this.lastProcessedBlock = state.lastIndexedBlock;

        // If a specific block number is forced via config, use it
        const configStart = this.configService.get('INDEXER_START_BLOCK_ETH');
        if (configStart && configStart !== 'latest' && !isNaN(Number(configStart))) {
            const forcedStart = Number(configStart);
            if (forcedStart > this.lastProcessedBlock) {
                this.logger.log(`ETH: Forcing start to block ${forcedStart} from configuration`);
                this.lastProcessedBlock = forcedStart - 1;
            }
        }

        this.logger.log(`ETH Indexer initialized. Last indexed block: ${this.lastProcessedBlock}`);
    }

    async poll(): Promise<void> {
        if (this.isRunning) {
            return;
        }

        this.isRunning = true;
        try {
            await this.stateRepo.setStatus('ETH', 'running');

            const latestBlock = await this.rpcService.getBlockNumber();
            let startBlock: number;

            // Determine starting block
            if (this.lastProcessedBlock === 0) {
                const configStart = this.configService.get('INDEXER_START_BLOCK_ETH');
                if (configStart === 'latest') {
                    startBlock = Math.max(0, latestBlock - 5);
                } else if (configStart && !isNaN(Number(configStart))) {
                    startBlock = Number(configStart);
                } else {
                    // Default to latest - 5 if completely fresh and no config
                    startBlock = Math.max(0, latestBlock - 5);
                }
            } else {
                startBlock = Number(this.lastProcessedBlock) + 1;
            }

            if (startBlock > latestBlock) {
                this.logger.debug('ETH: No new blocks to process');
                return;
            }

            const batchSize = parseInt(this.configService.get('INDEXER_BATCH_SIZE', '10'));
            const endBlock = Math.min(startBlock + batchSize - 1, latestBlock);

            this.logger.log(`ETH: Processing blocks ${startBlock} to ${endBlock}`);

            for (let blockNum = startBlock; blockNum <= endBlock; blockNum++) {
                await this.processBlock(blockNum);
                this.lastProcessedBlock = blockNum;
            }

            await this.stateRepo.updateLastIndexedBlock('ETH', this.lastProcessedBlock);
            await this.stateRepo.setStatus('ETH', 'idle');

        } catch (error) {
            this.logger.error(`ETH indexer error: ${error.message}`);
            await this.stateRepo.setStatus('ETH', 'error', error.message);
        } finally {
            this.isRunning = false;
        }
    }

    private async processBlock(blockNumber: number): Promise<void> {
        const block = await this.rpcService.getBlockByNumber(blockNumber, true);
        if (!block) {
            this.logger.warn(`ETH: Block ${blockNumber} not found`);
            return;
        }

        const timestamp = new Date(parseInt(block.timestamp, 16) * 1000);
        const txs = block.transactions as EthTransaction[];

        // Save block
        await this.blockRepo.upsert({
            chain: 'ETH',
            blockNumber: parseInt(block.number, 16),
            blockHash: block.hash,
            parentHash: block.parentHash,
            timestamp,
            miner: block.miner,
            difficulty: block.difficulty,
            totalDifficulty: block.totalDifficulty,
            nonce: block.nonce,
            gasUsed: parseInt(block.gasUsed, 16),
            gasLimit: parseInt(block.gasLimit, 16),
            baseFeePerGas: block.baseFeePerGas,
            txCount: txs.length,
            size: parseInt(block.size, 16),
            rawData: block,
        });

        // Process transactions
        if (txs.length > 0) {
            await this.processTransactions(txs, block.hash, blockNumber, timestamp);
        }

        this.logger.debug(`ETH: Block ${blockNumber} processed (${txs.length} txs)`);
    }

    private async processTransactions(
        transactions: EthTransaction[],
        blockHash: string,
        blockNumber: number,
        timestamp: Date,
    ): Promise<void> {
        // Get receipts in batch for logs
        const txHashes = transactions.map(tx => tx.hash);
        const receipts = await this.rpcService.getTransactionReceiptsBatch(txHashes);

        for (let i = 0; i < transactions.length; i++) {
            const tx = transactions[i];
            const receipt = receipts[i];

            // Save transaction
            await this.txRepo.upsert({
                chain: 'ETH',
                txHash: tx.hash,
                blockHash,
                blockNumber,
                txIndex: parseInt(tx.transactionIndex, 16),
                fromAddress: tx.from?.toLowerCase(),
                toAddress: tx.to?.toLowerCase(),
                value: tx.value,
                gasPrice: tx.gasPrice,
                maxFeePerGas: tx.maxFeePerGas,
                maxPriorityFeePerGas: tx.maxPriorityFeePerGas,
                gasLimit: parseInt(tx.gas, 16),
                gasUsed: receipt ? parseInt(receipt.gasUsed, 16) : undefined,
                nonce: parseInt(tx.nonce, 16),
                inputData: tx.input,
                status: receipt ? parseInt(receipt.status, 16) : undefined,
                contractAddress: receipt?.contractAddress?.toLowerCase(),
                timestamp,
                rawData: tx,
            });

            // Update address stats
            if (tx.from) {
                await this.addressRepo.updateStats('ETH', tx.from.toLowerCase(), {
                    txCount: 1,
                    sentCount: 1,
                    lastSeen: timestamp,
                });
            }
            if (tx.to) {
                await this.addressRepo.updateStats('ETH', tx.to.toLowerCase(), {
                    txCount: 1,
                    receivedCount: 1,
                    lastSeen: timestamp,
                });
            }

            // Process logs
            if (receipt && receipt.logs && receipt.logs.length > 0) {
                await this.processLogs(receipt.logs, blockNumber, blockHash);
            }
        }
    }

    private async processLogs(logs: EthLog[], blockNumber: number, blockHash: string): Promise<void> {
        for (const log of logs) {
            const exists = await this.logRepo.exists(log.transactionHash, parseInt(log.logIndex, 16));
            if (exists) continue;

            await this.logRepo.save({
                txHash: log.transactionHash,
                logIndex: parseInt(log.logIndex, 16),
                blockNumber,
                blockHash,
                address: log.address.toLowerCase(),
                topic0: log.topics[0] ?? undefined,
                topic1: log.topics[1] ?? undefined,
                topic2: log.topics[2] ?? undefined,
                topic3: log.topics[3] ?? undefined,
                data: log.data,
                removed: log.removed,
            });
        }
    }

    getStatus(): { isRunning: boolean; lastBlock: number } {
        return {
            isRunning: this.isRunning,
            lastBlock: this.lastProcessedBlock,
        };
    }
}
