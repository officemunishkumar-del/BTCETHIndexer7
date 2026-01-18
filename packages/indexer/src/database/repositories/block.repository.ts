import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Block } from '../entities/block.entity';

@Injectable()
export class BlockRepository {
    constructor(
        @InjectRepository(Block)
        private readonly repository: Repository<Block>,
    ) { }

    async save(block: Partial<Block>): Promise<Block> {
        return this.repository.save(block);
    }

    async saveMany(blocks: Partial<Block>[]): Promise<Block[]> {
        return this.repository.save(blocks);
    }

    async findByHash(blockHash: string): Promise<Block | null> {
        return this.repository.findOne({ where: { blockHash } });
    }

    async findByNumber(chain: 'ETH' | 'BTC', blockNumber: number): Promise<Block | null> {
        return this.repository.findOne({ where: { chain, blockNumber } });
    }

    async findLatest(chain: 'ETH' | 'BTC', limit: number = 10): Promise<Block[]> {
        return this.repository.find({
            where: { chain },
            order: { blockNumber: 'DESC' },
            take: limit,
        });
    }

    async getLatestBlockNumber(chain: 'ETH' | 'BTC'): Promise<number> {
        const result = await this.repository.findOne({
            where: { chain },
            order: { blockNumber: 'DESC' },
        });
        return result?.blockNumber || 0;
    }

    async exists(chain: 'ETH' | 'BTC', blockNumber: number): Promise<boolean> {
        const count = await this.repository.count({ where: { chain, blockNumber } });
        return count > 0;
    }

    async upsert(block: Partial<Block>): Promise<Block> {
        if (!block.blockHash) {
            throw new Error('blockHash is required');
        }
        const existing = await this.findByHash(block.blockHash);
        if (existing) {
            return this.repository.save({ ...existing, ...block });
        }
        return this.repository.save(block);
    }

    async getBlockCount(chain: 'ETH' | 'BTC'): Promise<number> {
        return this.repository.count({ where: { chain } });
    }

    async getBlocksInRange(
        chain: 'ETH' | 'BTC',
        startBlock: number,
        endBlock: number,
    ): Promise<Block[]> {
        return this.repository
            .createQueryBuilder('block')
            .where('block.chain = :chain', { chain })
            .andWhere('block.blockNumber >= :startBlock', { startBlock })
            .andWhere('block.blockNumber <= :endBlock', { endBlock })
            .orderBy('block.blockNumber', 'ASC')
            .getMany();
    }
}
