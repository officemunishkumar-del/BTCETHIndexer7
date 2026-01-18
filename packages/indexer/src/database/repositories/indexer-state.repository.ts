import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IndexerState } from '../entities/indexer-state.entity';

@Injectable()
export class IndexerStateRepository {
    constructor(
        @InjectRepository(IndexerState)
        private readonly repository: Repository<IndexerState>,
    ) { }

    async getState(chain: 'ETH' | 'BTC'): Promise<IndexerState | null> {
        return this.repository.findOne({ where: { chain } });
    }

    async getOrCreate(chain: 'ETH' | 'BTC'): Promise<IndexerState> {
        let state = await this.getState(chain);
        if (!state) {
            state = await this.repository.save({
                chain,
                lastIndexedBlock: 0,
                status: 'idle',
            });
        }
        return state;
    }

    async updateLastIndexedBlock(
        chain: 'ETH' | 'BTC',
        blockNumber: number,
        blockHash?: string,
    ): Promise<void> {
        const state = await this.getOrCreate(chain);
        state.lastIndexedBlock = blockNumber;
        state.lastIndexedHash = blockHash || state.lastIndexedHash;
        state.lastIndexedAt = new Date();
        await this.repository.save(state);
    }

    async setStatus(
        chain: 'ETH' | 'BTC',
        status: 'idle' | 'running' | 'error' | 'syncing',
        errorMessage?: string,
    ): Promise<void> {
        const state = await this.getOrCreate(chain);
        state.status = status;
        state.errorMessage = errorMessage ?? undefined;
        await this.repository.save(state);
    }

    async getAllStates(): Promise<IndexerState[]> {
        return this.repository.find();
    }
}
