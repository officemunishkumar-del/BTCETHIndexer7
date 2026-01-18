import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../entities/transaction.entity';
import { Log } from '../entities/log.entity';

@Injectable()
export class TransactionsService {
    constructor(
        @InjectRepository(Transaction)
        private readonly txRepository: Repository<Transaction>,
        @InjectRepository(Log)
        private readonly logRepository: Repository<Log>,
    ) { }

    async getLatest(chain?: 'ETH' | 'BTC', limit: number = 20): Promise<Transaction[]> {
        const query = this.txRepository.createQueryBuilder('tx');

        if (chain) {
            query.where('tx.chain = :chain', { chain });
        }

        return query
            .orderBy('tx.timestamp', 'DESC')
            .take(limit)
            .getMany();
    }

    async getByHash(txHash: string): Promise<Transaction | null> {
        return this.txRepository.findOne({
            where: { txHash },
        });
    }

    async getByBlock(blockNumber: number, chain?: 'ETH' | 'BTC'): Promise<Transaction[]> {
        const query = this.txRepository.createQueryBuilder('tx')
            .where('tx.blockNumber = :blockNumber', { blockNumber });

        if (chain) {
            query.andWhere('tx.chain = :chain', { chain });
        }

        return query.orderBy('tx.id', 'ASC').getMany();
    }

    async getByAddress(
        address: string,
        chain?: 'ETH' | 'BTC',
        limit: number = 50,
    ): Promise<Transaction[]> {
        const query = this.txRepository.createQueryBuilder('tx')
            .where('(tx.fromAddress = :address OR tx.toAddress = :address)', { address: address.toLowerCase() });

        if (chain) {
            query.andWhere('tx.chain = :chain', { chain });
        }

        return query
            .orderBy('tx.timestamp', 'DESC')
            .take(limit)
            .getMany();
    }

    async getLogs(txHash: string): Promise<Log[]> {
        return this.logRepository.find({
            where: { txHash },
            order: { logIndex: 'ASC' },
        });
    }

    async getLogsByAddress(address: string, limit: number = 100): Promise<Log[]> {
        return this.logRepository.find({
            where: { address: address.toLowerCase() },
            order: { blockNumber: 'DESC' },
            take: limit,
        });
    }

    async getStats(chain: 'ETH' | 'BTC'): Promise<{
        totalTransactions: number;
        last24hTransactions: number;
    }> {
        const total = await this.txRepository.count({ where: { chain } });

        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);

        const last24h = await this.txRepository
            .createQueryBuilder('tx')
            .where('tx.chain = :chain', { chain })
            .andWhere('tx.timestamp >= :oneDayAgo', { oneDayAgo })
            .getCount();

        return {
            totalTransactions: total,
            last24hTransactions: last24h,
        };
    }
}
