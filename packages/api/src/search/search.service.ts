import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Block } from '../entities/block.entity';
import { Transaction } from '../entities/transaction.entity';
import { Address } from '../entities/address.entity';
import OpenAI from 'openai';

export interface SearchResult {
    type: 'block' | 'transaction' | 'address';
    chain: 'ETH' | 'BTC';
    data: any;
    relevance: number;
}

export interface AISearchResult {
    query: string;
    interpretation: string;
    results: SearchResult[];
    suggestions: string[];
}

interface AIInterpretation {
    type: 'high_risk' | 'high_activity' | 'contracts' | 'recent' | 'block_search' | 'tx_search' | 'address_search' | 'general';
    description: string;
    params: {
        minRiskScore?: number;
        minTxCount?: number;
        blockNumber?: number;
        txHash?: string;
        address?: string;
        chain?: 'ETH' | 'BTC';
        limit?: number;
    };
}

@Injectable()
export class SearchService {
    private readonly logger = new Logger(SearchService.name);
    private openai: OpenAI | null = null;

    constructor(
        @InjectRepository(Block)
        private readonly blockRepository: Repository<Block>,
        @InjectRepository(Transaction)
        private readonly txRepository: Repository<Transaction>,
        @InjectRepository(Address)
        private readonly addressRepository: Repository<Address>,
        private readonly configService: ConfigService,
    ) {
        const apiKey = this.configService.get<string>('OPENAI_API_KEY');
        if (apiKey && apiKey.length > 10) {
            this.openai = new OpenAI({ apiKey });
            this.logger.log('OpenAI client initialized for AI-powered search');
        } else {
            this.logger.warn('OpenAI API key not found, using fallback keyword search');
        }
    }

    async search(query: string): Promise<SearchResult[]> {
        const results: SearchResult[] = [];
        const normalizedQuery = query.trim().toLowerCase();

        // Check if it's a block number
        if (/^\d+$/.test(normalizedQuery)) {
            const blockNumber = parseInt(normalizedQuery, 10);
            const blocks = await this.blockRepository.find({
                where: { blockNumber },
            });
            blocks.forEach(block => {
                results.push({
                    type: 'block',
                    chain: block.chain,
                    data: block,
                    relevance: 1.0,
                });
            });
        }

        // Check if it's a hash (transaction or block)
        if (/^0x[a-fA-F0-9]{64}$/.test(query) || /^[a-fA-F0-9]{64}$/.test(query)) {
            const hash = query.startsWith('0x') ? query : `0x${query}`;

            // Search transactions
            const tx = await this.txRepository.findOne({ where: { txHash: hash } });
            if (tx) {
                results.push({
                    type: 'transaction',
                    chain: tx.chain,
                    data: tx,
                    relevance: 1.0,
                });
            }

            // Search blocks
            const block = await this.blockRepository.findOne({ where: { blockHash: hash } });
            if (block) {
                results.push({
                    type: 'block',
                    chain: block.chain,
                    data: block,
                    relevance: 1.0,
                });
            }
        }

        // Check if it's an address
        if (/^0x[a-fA-F0-9]{40}$/.test(query) || /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(query) || /^bc1[a-zA-HJ-NP-Z0-9]{39,59}$/.test(query)) {
            const addresses = await this.addressRepository
                .createQueryBuilder('addr')
                .where('LOWER(addr.address) = LOWER(:query)', { query })
                .getMany();

            addresses.forEach(addr => {
                results.push({
                    type: 'address',
                    chain: addr.chain,
                    data: addr,
                    relevance: 1.0,
                });
            });
        }

        return results;
    }

    async aiSearch(query: string): Promise<AISearchResult> {
        const normalizedQuery = query.toLowerCase();

        // Use OpenAI for intelligent query interpretation if available
        let interpretation: AIInterpretation;
        if (this.openai) {
            try {
                interpretation = await this.aiInterpretQuery(query);
            } catch (error) {
                this.logger.error('OpenAI interpretation failed, falling back to keyword search', error);
                interpretation = this.interpretQuery(normalizedQuery);
            }
        } else {
            interpretation = this.interpretQuery(normalizedQuery);
        }

        const results = await this.executeInterpretedQuery(interpretation, normalizedQuery);
        const suggestions = this.generateSuggestions(normalizedQuery, results);

        return {
            query,
            interpretation: interpretation.description,
            results,
            suggestions,
        };
    }

    private async aiInterpretQuery(query: string): Promise<AIInterpretation> {
        if (!this.openai) {
            return this.interpretQuery(query.toLowerCase());
        }

        const systemPrompt = `You are a blockchain search query interpreter. Analyze the user's natural language query and extract structured search parameters.

Return a JSON object with this exact structure:
{
    "type": "high_risk" | "high_activity" | "contracts" | "recent" | "block_search" | "tx_search" | "address_search" | "general",
    "description": "A human-readable description of what you're searching for",
    "params": {
        "minRiskScore": number (0-1, for suspicious/risky searches),
        "minTxCount": number (for whale/high activity searches),
        "blockNumber": number (if searching for specific block),
        "txHash": string (if searching for specific transaction),
        "address": string (if searching for specific address),
        "chain": "ETH" | "BTC" (if chain is specified),
        "limit": number (default 20)
    }
}

Examples:
- "Find suspicious wallets" -> type: "high_risk", minRiskScore: 0.7
- "Show me whale addresses on Ethereum" -> type: "high_activity", minTxCount: 100, chain: "ETH"
- "Latest transactions" -> type: "recent", limit: 20
- "Smart contracts" -> type: "contracts"
- "block 24000000" -> type: "block_search", blockNumber: 24000000`;

        try {
            const response = await this.openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: query },
                ],
                temperature: 0.3,
                max_tokens: 300,
            });

            const content = response.choices[0]?.message?.content || '';

            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                return {
                    type: parsed.type || 'general',
                    description: parsed.description || `AI search for: ${query}`,
                    params: parsed.params || {},
                };
            }
        } catch (error) {
            this.logger.error('Failed to parse OpenAI response', error);
        }

        // Fallback to keyword interpretation
        return this.interpretQuery(query.toLowerCase());
    }

    private interpretQuery(query: string): AIInterpretation {
        // Simple NLP-like parsing
        if (query.includes('suspicious') || query.includes('fraud') || query.includes('risk')) {
            return {
                type: 'high_risk',
                description: 'Searching for high-risk or suspicious addresses',
                params: { minRiskScore: 0.7 },
            };
        }

        if (query.includes('whale') || query.includes('large') || query.includes('big')) {
            return {
                type: 'high_activity',
                description: 'Searching for high-activity wallets (whales)',
                params: { minTxCount: 100 },
            };
        }

        if (query.includes('latest') || query.includes('recent') || query.includes('new')) {
            return {
                type: 'recent',
                description: 'Searching for recent activity',
                params: { limit: 20 },
            };
        }

        if (query.includes('contract') || query.includes('smart contract')) {
            return {
                type: 'contracts',
                description: 'Searching for smart contracts',
                params: {},
            };
        }

        return {
            type: 'general',
            description: 'General search across all entities',
            params: {},
        };
    }

    private async executeInterpretedQuery(
        interpretation: AIInterpretation,
        originalQuery: string,
    ): Promise<SearchResult[]> {
        const results: SearchResult[] = [];
        const chainFilter = interpretation.params.chain;

        switch (interpretation.type) {
            case 'high_risk':
                const riskyQuery = this.addressRepository
                    .createQueryBuilder('addr')
                    .where('addr.riskScore >= :minRisk', { minRisk: interpretation.params.minRiskScore || 0.7 })
                    .orderBy('addr.riskScore', 'DESC')
                    .take(20);
                if (chainFilter) riskyQuery.andWhere('addr.chain = :chain', { chain: chainFilter });
                const riskyAddresses = await riskyQuery.getMany();

                riskyAddresses.forEach(addr => {
                    results.push({
                        type: 'address',
                        chain: addr.chain,
                        data: addr,
                        relevance: addr.riskScore || 0.5,
                    });
                });
                break;

            case 'high_activity':
                const whalesQuery = this.addressRepository
                    .createQueryBuilder('addr')
                    .where('addr.txCount >= :minTx', { minTx: interpretation.params.minTxCount || 100 })
                    .orderBy('addr.txCount', 'DESC')
                    .take(20);
                if (chainFilter) whalesQuery.andWhere('addr.chain = :chain', { chain: chainFilter });
                const whales = await whalesQuery.getMany();

                whales.forEach(addr => {
                    results.push({
                        type: 'address',
                        chain: addr.chain,
                        data: addr,
                        relevance: Math.min(addr.txCount / 1000, 1),
                    });
                });
                break;

            case 'contracts':
                const contractsQuery = this.addressRepository
                    .createQueryBuilder('addr')
                    .where('addr.isContract = true')
                    .orderBy('addr.txCount', 'DESC')
                    .take(20);
                if (chainFilter) contractsQuery.andWhere('addr.chain = :chain', { chain: chainFilter });
                const contracts = await contractsQuery.getMany();

                contracts.forEach(addr => {
                    results.push({
                        type: 'address',
                        chain: addr.chain,
                        data: addr,
                        relevance: 0.8,
                    });
                });
                break;

            case 'block_search':
                if (interpretation.params.blockNumber) {
                    const blockQuery: any = { blockNumber: interpretation.params.blockNumber };
                    if (chainFilter) blockQuery.chain = chainFilter;
                    const blocks = await this.blockRepository.find({ where: blockQuery });
                    blocks.forEach(block => {
                        results.push({
                            type: 'block',
                            chain: block.chain,
                            data: block,
                            relevance: 1.0,
                        });
                    });
                }
                break;

            case 'tx_search':
                if (interpretation.params.txHash) {
                    const tx = await this.txRepository.findOne({ where: { txHash: interpretation.params.txHash } });
                    if (tx) {
                        results.push({
                            type: 'transaction',
                            chain: tx.chain,
                            data: tx,
                            relevance: 1.0,
                        });
                    }
                }
                break;

            case 'address_search':
                if (interpretation.params.address) {
                    const addrQuery = this.addressRepository
                        .createQueryBuilder('addr')
                        .where('LOWER(addr.address) = LOWER(:address)', { address: interpretation.params.address });
                    if (chainFilter) addrQuery.andWhere('addr.chain = :chain', { chain: chainFilter });
                    const addresses = await addrQuery.getMany();
                    addresses.forEach(addr => {
                        results.push({
                            type: 'address',
                            chain: addr.chain,
                            data: addr,
                            relevance: 1.0,
                        });
                    });
                }
                break;

            case 'recent':
                const recentTxs = await this.txRepository
                    .createQueryBuilder('tx')
                    .orderBy('tx.timestamp', 'DESC')
                    .take(interpretation.params.limit || 20)
                    .getMany();

                recentTxs.forEach(tx => {
                    results.push({
                        type: 'transaction',
                        chain: tx.chain,
                        data: tx,
                        relevance: 0.9,
                    });
                });
                break;

            default:
                // Return regular search results
                return this.search(originalQuery);
        }

        return results;
    }

    private generateSuggestions(query: string, results: SearchResult[]): string[] {
        const suggestions: string[] = [];

        if (results.length === 0) {
            suggestions.push('Try searching for a specific address, transaction hash, or block number');
            suggestions.push('Use keywords like "suspicious", "whale", or "latest" for AI-powered search');
        }

        if (query.includes('eth') || query.includes('ethereum')) {
            suggestions.push('Filter by chain: ETH');
        }

        if (query.includes('btc') || query.includes('bitcoin')) {
            suggestions.push('Filter by chain: BTC');
        }

        return suggestions;
    }
}
