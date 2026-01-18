import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Log } from '../entities/log.entity';

@Injectable()
export class LogRepository {
    constructor(
        @InjectRepository(Log)
        private readonly repository: Repository<Log>,
    ) { }

    async save(log: Partial<Log>): Promise<Log> {
        return this.repository.save(log);
    }

    async saveMany(logs: Partial<Log>[]): Promise<Log[]> {
        return this.repository.save(logs);
    }

    async findByTxHash(txHash: string): Promise<Log[]> {
        return this.repository.find({
            where: { txHash },
            order: { logIndex: 'ASC' },
        });
    }

    async findByAddress(address: string, limit: number = 100): Promise<Log[]> {
        return this.repository.find({
            where: { address },
            order: { blockNumber: 'DESC' },
            take: limit,
        });
    }

    async findByTopic(topic0: string, limit: number = 100): Promise<Log[]> {
        return this.repository.find({
            where: { topic0 },
            order: { blockNumber: 'DESC' },
            take: limit,
        });
    }

    async findByBlock(blockNumber: number): Promise<Log[]> {
        return this.repository.find({
            where: { blockNumber },
            order: { logIndex: 'ASC' },
        });
    }

    async exists(txHash: string, logIndex: number): Promise<boolean> {
        const count = await this.repository.count({ where: { txHash, logIndex } });
        return count > 0;
    }

    async getLogCount(): Promise<number> {
        return this.repository.count();
    }
}
