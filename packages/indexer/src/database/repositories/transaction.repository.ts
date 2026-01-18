import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../entities/transaction.entity';

@Injectable()
export class TransactionRepository {
    constructor(
        @InjectRepository(Transaction)
        private readonly repository: Repository<Transaction>,
    ) { }

    async save(tx: Partial<Transaction>): Promise<Transaction> {
        return this.repository.save(tx);
    }

    async saveMany(txs: Partial<Transaction>[]): Promise<Transaction[]> {
        return this.repository.save(txs);
    }

    async findByHash(txHash: string): Promise<Transaction | null> {
        return this.repository.findOne({ where: { txHash } });
    }

    async findByBlock(blockNumber: number, chain?: 'ETH' | 'BTC'): Promise<Transaction[]> {
        const where: any = { blockNumber };
        if (chain) where.chain = chain;
        return this.repository.find({ where, order: { txIndex: 'ASC' } });
    }

    async findByAddress(address: string, chain?: 'ETH' | 'BTC', limit: number = 50): Promise<Transaction[]> {
        const query = this.repository
            .createQueryBuilder('tx')
            .where('(tx.fromAddress = :address OR tx.toAddress = :address)', { address });

        if (chain) {
            query.andWhere('tx.chain = :chain', { chain });
        }

        return query
            .orderBy('tx.timestamp', 'DESC')
            .take(limit)
            .getMany();
    }

    async getLatest(chain: 'ETH' | 'BTC', limit: number = 10): Promise<Transaction[]> {
        return this.repository.find({
            where: { chain },
            order: { timestamp: 'DESC' },
            take: limit,
        });
    }

    async exists(txHash: string): Promise<boolean> {
        const count = await this.repository.count({ where: { txHash } });
        return count > 0;
    }

    async upsert(tx: Partial<Transaction>): Promise<Transaction> {
        if (!tx.txHash) {
            throw new Error('txHash is required');
        }
        const existing = await this.findByHash(tx.txHash);
        if (existing) {
            return this.repository.save({ ...existing, ...tx });
        }
        return this.repository.save(tx);
    }

    async getTransactionCount(chain: 'ETH' | 'BTC'): Promise<number> {
        return this.repository.count({ where: { chain } });
    }

    async getAddressTransactionCount(address: string, chain?: 'ETH' | 'BTC'): Promise<number> {
        const query = this.repository
            .createQueryBuilder('tx')
            .where('(tx.fromAddress = :address OR tx.toAddress = :address)', { address });

        if (chain) {
            query.andWhere('tx.chain = :chain', { chain });
        }

        return query.getCount();
    }
}
