import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnGatewayInit,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Block } from '../entities/block.entity';
import { Transaction } from '../entities/transaction.entity';

@WebSocketGateway({
    cors: {
        origin: '*',
    },
    namespace: '/blockchain',
})
export class BlockchainGateway
    implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    private readonly logger = new Logger(BlockchainGateway.name);
    private lastBlockNumbers: { ETH: number; BTC: number } = { ETH: 0, BTC: 0 };

    @WebSocketServer()
    server: Server;

    constructor(
        @InjectRepository(Block)
        private readonly blockRepository: Repository<Block>,
        @InjectRepository(Transaction)
        private readonly txRepository: Repository<Transaction>,
    ) { }

    afterInit() {
        this.logger.log('WebSocket Gateway initialized');

        // Start polling for new blocks to emit
        this.startBlockPolling();
    }

    handleConnection(client: Socket) {
        this.logger.log(`Client connected: ${client.id}`);

        // Send current state to new client
        this.sendLatestData(client);
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }

    @SubscribeMessage('subscribe')
    handleSubscribe(client: Socket, payload: { chains: ('ETH' | 'BTC')[] }) {
        payload.chains.forEach(chain => {
            client.join(`chain:${chain}`);
            this.logger.log(`Client ${client.id} subscribed to ${chain}`);
        });
        return { event: 'subscribed', data: payload.chains };
    }

    @SubscribeMessage('unsubscribe')
    handleUnsubscribe(client: Socket, payload: { chains: ('ETH' | 'BTC')[] }) {
        payload.chains.forEach(chain => {
            client.leave(`chain:${chain}`);
            this.logger.log(`Client ${client.id} unsubscribed from ${chain}`);
        });
        return { event: 'unsubscribed', data: payload.chains };
    }

    private async sendLatestData(client: Socket) {
        const [latestBlocks, latestTxs] = await Promise.all([
            this.blockRepository.find({
                order: { timestamp: 'DESC' },
                take: 10,
            }),
            this.txRepository.find({
                order: { timestamp: 'DESC' },
                take: 10,
            }),
        ]);

        client.emit('initial_data', {
            blocks: latestBlocks,
            transactions: latestTxs,
        });
    }

    private startBlockPolling() {
        setInterval(async () => {
            await this.checkForNewBlocks('ETH');
            await this.checkForNewBlocks('BTC');
        }, 2000); // Check every 2 seconds
    }

    private async checkForNewBlocks(chain: 'ETH' | 'BTC') {
        try {
            const latestBlock = await this.blockRepository.findOne({
                where: { chain },
                order: { blockNumber: 'DESC' },
            });

            if (!latestBlock) return;

            if (latestBlock.blockNumber > this.lastBlockNumbers[chain]) {
                // Emit new block
                this.server.to(`chain:${chain}`).emit('new_block', latestBlock);
                this.server.emit('new_block', latestBlock); // Also emit to all

                // Get transactions for this block
                const txs = await this.txRepository.find({
                    where: { blockNumber: latestBlock.blockNumber, chain },
                });

                if (txs.length > 0) {
                    this.server.to(`chain:${chain}`).emit('new_transactions', txs);
                    this.server.emit('new_transactions', txs);
                }

                this.lastBlockNumbers[chain] = latestBlock.blockNumber;
                this.logger.debug(`Emitted new ${chain} block: ${latestBlock.blockNumber}`);
            }
        } catch (error) {
            this.logger.error(`Error checking for new ${chain} blocks:`, error);
        }
    }

    // Public method to manually emit events (can be called from other services)
    emitNewBlock(block: Block) {
        this.server.to(`chain:${block.chain}`).emit('new_block', block);
        this.server.emit('new_block', block);
    }

    emitNewTransaction(tx: Transaction) {
        this.server.to(`chain:${tx.chain}`).emit('new_transaction', tx);
        this.server.emit('new_transaction', tx);
    }
}
