import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Interval } from '@nestjs/schedule';
import { EthereumIndexer } from '../ethereum/eth.indexer';
import { BitcoinIndexer } from '../bitcoin/btc.indexer';

@Injectable()
export class SchedulerService implements OnModuleInit {
    private readonly logger = new Logger(SchedulerService.name);
    private pollInterval: number;
    private ethEnabled = true;
    private btcEnabled = true;

    constructor(
        private readonly ethIndexer: EthereumIndexer,
        private readonly btcIndexer: BitcoinIndexer,
        private readonly configService: ConfigService,
    ) {
        this.pollInterval = parseInt(
            this.configService.get('INDEXER_POLL_INTERVAL', '1000'),
            10,
        );
    }

    async onModuleInit() {
        this.logger.log('🔄 Scheduler Service Initialized');
        this.logger.log(`⏱️  Poll interval: ${this.pollInterval}ms`);

        // Start initial poll immediately
        this.pollAll();
    }

    @Interval(1000) // Default 1 second interval
    async pollAll(): Promise<void> {
        await Promise.all([
            this.pollEthereum(),
            this.pollBitcoin(),
        ]);
    }

    private async pollEthereum(): Promise<void> {
        if (!this.ethEnabled) return;

        try {
            await this.ethIndexer.poll();
        } catch (error) {
            this.logger.error(`ETH polling error: ${error.message}`);
        }
    }

    private async pollBitcoin(): Promise<void> {
        if (!this.btcEnabled) return;

        try {
            await this.btcIndexer.poll();
        } catch (error) {
            this.logger.error(`BTC polling error: ${error.message}`);
        }
    }

    enableEthereum(enabled: boolean): void {
        this.ethEnabled = enabled;
        this.logger.log(`ETH indexer ${enabled ? 'enabled' : 'disabled'}`);
    }

    enableBitcoin(enabled: boolean): void {
        this.btcEnabled = enabled;
        this.logger.log(`BTC indexer ${enabled ? 'enabled' : 'disabled'}`);
    }

    getStatus(): {
        eth: { enabled: boolean; isRunning: boolean; lastBlock: number };
        btc: { enabled: boolean; isRunning: boolean; lastBlock: number };
        pollInterval: number;
    } {
        const ethStatus = this.ethIndexer.getStatus();
        const btcStatus = this.btcIndexer.getStatus();

        return {
            eth: { enabled: this.ethEnabled, ...ethStatus },
            btc: { enabled: this.btcEnabled, ...btcStatus },
            pollInterval: this.pollInterval,
        };
    }
}
