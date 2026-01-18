import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BitcoinRpcService, BtcBlock, BtcTransaction } from './btc-rpc.service';
import { BlockRepository } from '../database/repositories/block.repository';
import { TransactionRepository } from '../database/repositories/transaction.repository';
import { AddressRepository } from '../database/repositories/address.repository';
import { IndexerStateRepository } from '../database/repositories/indexer-state.repository';

@Injectable()
export class BitcoinIndexer implements OnModuleInit {
    private readonly logger = new Logger(BitcoinIndexer.name);
    private isRunning = false;
    private lastProcessedBlock = 0;

    constructor(
        private readonly rpcService: BitcoinRpcService,
        private readonly blockRepo: BlockRepository,
        private readonly txRepo: TransactionRepository,
        private readonly addressRepo: AddressRepository,
        private readonly stateRepo: IndexerStateRepository,
        private readonly configService: ConfigService,
    ) { }

    async onModuleInit() {
        const state = await this.stateRepo.getOrCreate('BTC');
        this.lastProcessedBlock = state.lastIndexedBlock;

        // If a specific block number is forced via config, use it
        const configStart = this.configService.get('INDEXER_START_BLOCK_BTC');
        if (configStart && configStart !== 'latest' && !isNaN(Number(configStart))) {
            const forcedStart = Number(configStart);
            if (forcedStart > this.lastProcessedBlock) {
                this.logger.log(`BTC: Forcing start to block ${forcedStart} from configuration`);
                this.lastProcessedBlock = forcedStart - 1;
            }
        }

        this.logger.log(`BTC Indexer initialized. Last indexed block: ${this.lastProcessedBlock}`);
    }

    async poll(): Promise<void> {
        if (this.isRunning) {
            return;
        }

        this.isRunning = true;
        try {
            await this.stateRepo.setStatus('BTC', 'running');

            const tipHeight = await this.rpcService.getTipHeight();
            let startBlock: number;

            // Determine starting block
            if (this.lastProcessedBlock === 0) {
                const configStart = this.configService.get('INDEXER_START_BLOCK_BTC');
                if (configStart === 'latest') {
                    startBlock = tipHeight - 5;
                } else if (configStart && !isNaN(Number(configStart))) {
                    startBlock = Number(configStart);
                } else {
                    // Default to tip - 5 if completely fresh and no config
                    startBlock = Math.max(0, tipHeight - 5);
                }
            } else {
                startBlock = Number(this.lastProcessedBlock) + 1;
            }

            if (startBlock > tipHeight) {
                this.logger.debug('BTC: No new blocks to process');
                return;
            }

            const batchSize = parseInt(this.configService.get('INDEXER_BATCH_SIZE', '10'));
            const endBlock = Math.min(startBlock + batchSize - 1, tipHeight);

            this.logger.log(`BTC: Processing blocks ${startBlock} to ${endBlock}`);

            for (let height = startBlock; height <= endBlock; height++) {
                await this.processBlock(height);
                this.lastProcessedBlock = height;
            }

            await this.stateRepo.updateLastIndexedBlock('BTC', this.lastProcessedBlock);
            await this.stateRepo.setStatus('BTC', 'idle');

        } catch (error) {
            this.logger.error(`BTC indexer error: ${error.message}`);
            await this.stateRepo.setStatus('BTC', 'error', error.message);
        } finally {
            this.isRunning = false;
        }
    }

    private async processBlock(height: number): Promise<void> {
        // Get block hash first
        const blockHash = await this.rpcService.getBlockHash(height);
        const block = await this.rpcService.getBlock(blockHash);

        const timestamp = new Date(block.timestamp * 1000);

        // Save block
        await this.blockRepo.upsert({
            chain: 'BTC',
            blockNumber: block.height,
            blockHash: block.id,
            parentHash: block.previousblockhash,
            timestamp,
            difficulty: block.difficulty.toString(),
            nonce: block.nonce.toString(),
            txCount: block.tx_count,
            size: block.size,
            weight: block.weight,
            version: block.version,
            merkleRoot: block.merkle_root,
            rawData: block,
        });

        // Process transactions (fetch in batches of 25)
        if (block.tx_count > 0) {
            await this.processBlockTransactions(blockHash, block.tx_count, timestamp);
        }

        this.logger.debug(`BTC: Block ${height} processed (${block.tx_count} txs)`);
    }

    private async processBlockTransactions(
        blockHash: string,
        txCount: number,
        timestamp: Date,
    ): Promise<void> {
        const batchSize = 25; // Esplora returns 25 txs per request

        for (let startIndex = 0; startIndex < txCount; startIndex += batchSize) {
            const transactions = await this.rpcService.getBlockTransactions(blockHash, startIndex);

            for (const tx of transactions) {
                await this.processTransaction(tx, blockHash, timestamp);
            }
        }
    }

    private async processTransaction(
        tx: BtcTransaction,
        blockHash: string,
        timestamp: Date,
    ): Promise<void> {
        // Calculate total input and output values
        const totalInput = tx.vin.reduce((sum, vin) => sum + (vin.prevout?.value || 0), 0);
        const totalOutput = tx.vout.reduce((sum, vout) => sum + vout.value, 0);
        const isCoinbase = tx.vin.some(vin => vin.is_coinbase);

        // Get input addresses
        const inputAddresses = tx.vin
            .filter(vin => vin.prevout?.scriptpubkey_address)
            .map(vin => vin.prevout!.scriptpubkey_address!);

        // Get output addresses
        const outputAddresses = tx.vout
            .filter(vout => vout.scriptpubkey_address)
            .map(vout => vout.scriptpubkey_address!);

        // Save transaction
        await this.txRepo.upsert({
            chain: 'BTC',
            txHash: tx.txid,
            blockHash,
            blockNumber: tx.status.block_height,
            fromAddress: inputAddresses[0] ?? undefined,
            toAddress: outputAddresses[0] ?? undefined,
            value: totalOutput.toString(),
            fee: tx.fee?.toString(),
            timestamp,
            isCoinbase,
            rawData: tx,
        });

        // Update address stats for inputs
        for (const address of inputAddresses) {
            await this.addressRepo.updateStats('BTC', address, {
                txCount: 1,
                sentCount: 1,
                lastSeen: timestamp,
            });
        }

        // Update address stats for outputs
        for (const address of outputAddresses) {
            await this.addressRepo.updateStats('BTC', address, {
                txCount: 1,
                receivedCount: 1,
                lastSeen: timestamp,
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
