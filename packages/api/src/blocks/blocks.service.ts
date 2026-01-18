import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Block } from '../entities/block.entity';

@Injectable()
export class BlocksService {
    constructor(
        @InjectRepository(Block)
        private readonly blockRepository: Repository<Block>,
    ) { }

    async getLatest(chain?: 'ETH' | 'BTC', limit: number = 20): Promise<Block[]> {
        const query = this.blockRepository.createQueryBuilder('block');

        if (chain) {
            query.where('block.chain = :chain', { chain });
        }

        return query
            .orderBy('block.blockNumber', 'DESC')
            .take(limit)
            .getMany();
    }

    async getByNumber(chain: 'ETH' | 'BTC', blockNumber: number): Promise<Block | null> {
        return this.blockRepository.findOne({
            where: { chain, blockNumber },
        });
    }

    async getByHash(blockHash: string): Promise<Block | null> {
        return this.blockRepository.findOne({
            where: { blockHash },
        });
    }

    async getStats(chain: 'ETH' | 'BTC'): Promise<{
        totalBlocks: number;
        latestBlock: number;
        totalTransactions: number;
    }> {
        const result = await this.blockRepository
            .createQueryBuilder('block')
            .select([
                'COUNT(*)::int as "totalBlocks"',
                'MAX(block.blockNumber)::int as "latestBlock"',
                'SUM(block.txCount)::int as "totalTransactions"',
            ])
            .where('block.chain = :chain', { chain })
            .getRawOne();

        return {
            totalBlocks: result?.totalBlocks || 0,
            latestBlock: result?.latestBlock || 0,
            totalTransactions: result?.totalTransactions || 0,
        };
    }

    async getBlockRange(
        chain: 'ETH' | 'BTC',
        startBlock: number,
        endBlock: number,
    ): Promise<Block[]> {
        return this.blockRepository
            .createQueryBuilder('block')
            .where('block.chain = :chain', { chain })
            .andWhere('block.blockNumber >= :startBlock', { startBlock })
            .andWhere('block.blockNumber <= :endBlock', { endBlock })
            .orderBy('block.blockNumber', 'ASC')
            .getMany();
    }
}
