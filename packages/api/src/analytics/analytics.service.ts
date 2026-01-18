import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Block } from '../entities/block.entity';
import { Transaction } from '../entities/transaction.entity';
import { Address } from '../entities/address.entity';
import { IndexerState } from '../entities/indexer-state.entity';

export interface NetworkStats {
    chain: 'ETH' | 'BTC';
    totalBlocks: number;
    totalTransactions: number;
    totalAddresses: number;
    latestBlock: number;
    avgBlockTime: number;
    avgTxPerBlock: number;
}

export interface TimeSeriesData {
    timestamp: Date;
    value: number;
}

@Injectable()
export class AnalyticsService {
    constructor(
        @InjectRepository(Block)
        private readonly blockRepository: Repository<Block>,
        @InjectRepository(Transaction)
        private readonly txRepository: Repository<Transaction>,
        @InjectRepository(Address)
        private readonly addressRepository: Repository<Address>,
        @InjectRepository(IndexerState)
        private readonly stateRepository: Repository<IndexerState>,
    ) { }

    async getNetworkStats(chain: 'ETH' | 'BTC'): Promise<NetworkStats> {
        const [blockStats, txCount, addressCount, latestBlock] = await Promise.all([
            this.blockRepository
                .createQueryBuilder('block')
                .select([
                    'COUNT(*)::int as count',
                    'AVG(block.txCount)::float as avgTxPerBlock',
                ])
                .where('block.chain = :chain', { chain })
                .getRawOne(),

            this.txRepository.count({ where: { chain } }),
            this.addressRepository.count({ where: { chain } }),

            this.blockRepository.findOne({
                where: { chain },
                order: { blockNumber: 'DESC' },
            }),
        ]);

        // Calculate average block time from last 100 blocks
        const recentBlocks = await this.blockRepository.find({
            where: { chain },
            order: { blockNumber: 'DESC' },
            take: 100,
        });

        let avgBlockTime = 0;
        if (recentBlocks.length > 1) {
            const timeDiffs: number[] = [];
            for (let i = 1; i < recentBlocks.length; i++) {
                const diff = recentBlocks[i - 1].timestamp.getTime() - recentBlocks[i].timestamp.getTime();
                timeDiffs.push(diff / 1000); // Convert to seconds
            }
            avgBlockTime = timeDiffs.reduce((a, b) => a + b, 0) / timeDiffs.length;
        }

        return {
            chain,
            totalBlocks: blockStats?.count || 0,
            totalTransactions: txCount,
            totalAddresses: addressCount,
            latestBlock: latestBlock?.blockNumber || 0,
            avgBlockTime,
            avgTxPerBlock: blockStats?.avgTxPerBlock || 0,
        };
    }

    async getTransactionVolume(
        chain: 'ETH' | 'BTC',
        interval: 'hour' | 'day' = 'hour',
        limit: number = 24,
    ): Promise<TimeSeriesData[]> {
        const intervalSql = interval === 'hour'
            ? "date_trunc('hour', timestamp)"
            : "date_trunc('day', timestamp)";

        const result = await this.txRepository
            .createQueryBuilder('tx')
            .select([
                `${intervalSql} as timestamp`,
                'COUNT(*)::int as value',
            ])
            .where('tx.chain = :chain', { chain })
            .groupBy(intervalSql)
            .orderBy('timestamp', 'DESC')
            .limit(limit)
            .getRawMany();

        return result.map(r => ({
            timestamp: new Date(r.timestamp),
            value: r.value,
        })).reverse();
    }

    async getBlockStats(
        chain: 'ETH' | 'BTC',
        limit: number = 24,
    ): Promise<TimeSeriesData[]> {
        const result = await this.blockRepository
            .createQueryBuilder('block')
            .select([
                "date_trunc('hour', timestamp) as timestamp",
                'COUNT(*)::int as value',
            ])
            .where('block.chain = :chain', { chain })
            .groupBy("date_trunc('hour', timestamp)")
            .orderBy('timestamp', 'DESC')
            .limit(limit)
            .getRawMany();

        return result.map(r => ({
            timestamp: new Date(r.timestamp),
            value: r.value,
        })).reverse();
    }

    async getActiveAddresses(
        chain: 'ETH' | 'BTC',
        hours: number = 24,
    ): Promise<number> {
        const since = new Date();
        since.setHours(since.getHours() - hours);

        return this.addressRepository
            .createQueryBuilder('addr')
            .where('addr.chain = :chain', { chain })
            .andWhere('addr.lastSeen >= :since', { since })
            .getCount();
    }

    async getIndexerStatus(): Promise<IndexerState[]> {
        return this.stateRepository.find();
    }

    async getDashboardData(): Promise<{
        eth: NetworkStats;
        btc: NetworkStats;
        indexerStatus: IndexerState[];
        recentBlocks: Block[];
        recentTransactions: Transaction[];
    }> {
        const [eth, btc, indexerStatus, recentBlocks, recentTransactions] = await Promise.all([
            this.getNetworkStats('ETH'),
            this.getNetworkStats('BTC'),
            this.getIndexerStatus(),
            this.blockRepository.find({
                order: { timestamp: 'DESC' },
                take: 10,
            }),
            this.txRepository.find({
                order: { timestamp: 'DESC' },
                take: 10,
            }),
        ]);

        return {
            eth,
            btc,
            indexerStatus,
            recentBlocks,
            recentTransactions,
        };
    }
}
