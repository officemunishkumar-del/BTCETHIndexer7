import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from '../entities/address.entity';
import { Transaction } from '../entities/transaction.entity';

export interface WalletInfo {
    address: string;
    chain: 'ETH' | 'BTC';
    balance: string;
    txCount: number;
    totalReceived: string;
    totalSent: string;
    firstSeen: Date | null;
    lastSeen: Date | null;
    labels: string[];
    riskScore: number | null;
    isContract: boolean;
}

export interface WalletSummary {
    address: string;
    chain: 'ETH' | 'BTC';
    summary: string;
    activityLevel: 'low' | 'medium' | 'high';
    patterns: string[];
}

@Injectable()
export class WalletService {
    constructor(
        @InjectRepository(Address)
        private readonly addressRepository: Repository<Address>,
        @InjectRepository(Transaction)
        private readonly txRepository: Repository<Transaction>,
    ) { }

    async getWalletInfo(address: string, chain?: 'ETH' | 'BTC'): Promise<WalletInfo | null> {
        const query = this.addressRepository.createQueryBuilder('addr')
            .where('LOWER(addr.address) = LOWER(:address)', { address });

        if (chain) {
            query.andWhere('addr.chain = :chain', { chain });
        }

        const result = await query.getOne();

        if (!result) {
            // Return basic info even if not in database yet
            return {
                address,
                chain: chain || 'ETH',
                balance: '0',
                txCount: 0,
                totalReceived: '0',
                totalSent: '0',
                firstSeen: null,
                lastSeen: null,
                labels: [],
                riskScore: null,
                isContract: false,
            };
        }

        return {
            address: result.address,
            chain: result.chain,
            balance: result.balance,
            txCount: result.txCount,
            totalReceived: result.totalReceived,
            totalSent: result.totalSent,
            firstSeen: result.firstSeen,
            lastSeen: result.lastSeen,
            labels: result.labels || [],
            riskScore: result.riskScore,
            isContract: result.isContract,
        };
    }

    async getTransactions(
        address: string,
        chain?: 'ETH' | 'BTC',
        limit: number = 50,
        offset: number = 0,
    ): Promise<{ transactions: Transaction[]; total: number }> {
        const query = this.txRepository.createQueryBuilder('tx')
            .where('(LOWER(tx.fromAddress) = LOWER(:address) OR LOWER(tx.toAddress) = LOWER(:address))', { address });

        if (chain) {
            query.andWhere('tx.chain = :chain', { chain });
        }

        const total = await query.getCount();

        const transactions = await query
            .orderBy('tx.timestamp', 'DESC')
            .skip(offset)
            .take(limit)
            .getMany();

        return { transactions, total };
    }

    async getSummary(address: string, chain?: 'ETH' | 'BTC'): Promise<WalletSummary> {
        const info = await this.getWalletInfo(address, chain);
        const { transactions, total } = await this.getTransactions(address, chain, 100);

        // Calculate activity level
        let activityLevel: 'low' | 'medium' | 'high' = 'low';
        if (total > 100) activityLevel = 'high';
        else if (total > 20) activityLevel = 'medium';

        // Detect patterns
        const patterns: string[] = [];

        const sentCount = transactions.filter(tx =>
            tx.fromAddress?.toLowerCase() === address.toLowerCase()
        ).length;

        const receivedCount = transactions.filter(tx =>
            tx.toAddress?.toLowerCase() === address.toLowerCase()
        ).length;

        if (sentCount > receivedCount * 2) {
            patterns.push('High outgoing activity');
        }
        if (receivedCount > sentCount * 2) {
            patterns.push('High incoming activity');
        }
        if (info?.isContract) {
            patterns.push('Smart contract');
        }

        // Generate summary
        const summary = `Address ${address.slice(0, 10)}... has ${total} transactions. ` +
            `Activity level: ${activityLevel}. ` +
            (info?.riskScore ? `Risk score: ${(info.riskScore * 100).toFixed(1)}%` : 'No risk assessment available.');

        return {
            address,
            chain: chain || 'ETH',
            summary,
            activityLevel,
            patterns,
        };
    }

    async search(query: string, limit: number = 20): Promise<Address[]> {
        return this.addressRepository
            .createQueryBuilder('addr')
            .where('LOWER(addr.address) LIKE LOWER(:query)', { query: `%${query}%` })
            .orWhere(':query = ANY(addr.labels)', { query })
            .take(limit)
            .getMany();
    }

    async getTopAddresses(chain: 'ETH' | 'BTC', limit: number = 10): Promise<Address[]> {
        return this.addressRepository.find({
            where: { chain },
            order: { txCount: 'DESC' },
            take: limit,
        });
    }
}
