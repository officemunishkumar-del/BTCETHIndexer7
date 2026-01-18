import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from '../entities/address.entity';

@Injectable()
export class AddressRepository {
    constructor(
        @InjectRepository(Address)
        private readonly repository: Repository<Address>,
    ) { }

    async save(address: Partial<Address>): Promise<Address> {
        return this.repository.save(address);
    }

    async findByAddress(chain: 'ETH' | 'BTC', address: string): Promise<Address | null> {
        return this.repository.findOne({ where: { chain, address } });
    }

    async upsert(data: Partial<Address>): Promise<Address> {
        if (!data.chain || !data.address) {
            throw new Error('chain and address are required');
        }
        const existing = await this.findByAddress(data.chain, data.address);
        if (existing) {
            return this.repository.save({ ...existing, ...data });
        }
        return this.repository.save(data);
    }

    async updateStats(
        chain: 'ETH' | 'BTC',
        address: string,
        updates: {
            txCount?: number;
            receivedCount?: number;
            sentCount?: number;
            lastSeen?: Date;
        },
    ): Promise<void> {
        const existing = await this.findByAddress(chain, address);
        if (existing) {
            if (updates.txCount !== undefined) existing.txCount += updates.txCount;
            if (updates.receivedCount !== undefined) existing.receivedCount += updates.receivedCount;
            if (updates.sentCount !== undefined) existing.sentCount += updates.sentCount;
            if (updates.lastSeen) existing.lastSeen = updates.lastSeen;
            await this.repository.save(existing);
        } else {
            await this.repository.save({
                chain,
                address,
                txCount: updates.txCount || 0,
                receivedCount: updates.receivedCount || 0,
                sentCount: updates.sentCount || 0,
                firstSeen: updates.lastSeen,
                lastSeen: updates.lastSeen,
            });
        }
    }

    async getTopByTransactions(chain: 'ETH' | 'BTC', limit: number = 10): Promise<Address[]> {
        return this.repository.find({
            where: { chain },
            order: { txCount: 'DESC' },
            take: limit,
        });
    }

    async getHighRiskAddresses(chain: 'ETH' | 'BTC', threshold: number = 0.7): Promise<Address[]> {
        return this.repository
            .createQueryBuilder('addr')
            .where('addr.chain = :chain', { chain })
            .andWhere('addr.riskScore >= :threshold', { threshold })
            .orderBy('addr.riskScore', 'DESC')
            .getMany();
    }

    async search(query: string, chain?: 'ETH' | 'BTC', limit: number = 20): Promise<Address[]> {
        const qb = this.repository
            .createQueryBuilder('addr')
            .where('addr.address ILIKE :query', { query: `%${query}%` });

        if (chain) {
            qb.andWhere('addr.chain = :chain', { chain });
        }

        return qb.take(limit).getMany();
    }
}
