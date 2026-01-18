'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const fetcher = (url: string) => fetch(`${API_URL}${url}`).then(res => res.json());

interface Block {
    id: number;
    chain: 'ETH' | 'BTC';
    blockNumber: number;
    blockHash: string;
    timestamp: string;
    txCount: number;
    miner?: string;
    gasUsed?: number;
}

const BlockSection = ({ chain, limit = 50 }: { chain: 'ETH' | 'BTC', limit?: number }) => {
    const { data, isLoading, error } = useSWR(
        `/api/blocks?chain=${chain}&limit=${limit}`,
        fetcher,
        { refreshInterval: 5000 }
    );

    const blocks: Block[] = Array.isArray(data) ? data : [];

    const formatTime = (timestamp: string) => {
        try {
            return new Date(timestamp).toLocaleString();
        } catch {
            return '-';
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${chain === 'ETH' ? 'chain-eth' : 'chain-btc'} flex items-center justify-center text-xl font-bold`}>
                    {chain === 'ETH' ? 'Ξ' : '₿'}
                </div>
                <h2 className="text-xl font-semibold">{chain === 'ETH' ? 'Ethereum' : 'Bitcoin'} Blocks</h2>
            </div>

            <div className="glass rounded-xl overflow-hidden">
                {isLoading ? (
                    <div className="p-12 text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                        <p className="text-slate-400 mt-4">Loading {chain} blocks...</p>
                    </div>
                ) : error ? (
                    <div className="p-12 text-center">
                        <span className="text-4xl block mb-4">⚠️</span>
                        <p className="text-red-400">Failed to load {chain} blocks</p>
                    </div>
                ) : blocks.length === 0 ? (
                    <div className="p-12 text-center">
                        <span className="text-6xl block mb-4 opacity-50">📦</span>
                        <p className="text-slate-400 text-lg">No {chain} blocks indexed yet</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Block Number</th>
                                    <th>Hash</th>
                                    <th>Transactions</th>
                                    <th>Miner</th>
                                    <th>Gas Used</th>
                                    <th>Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {blocks.map((block) => (
                                    <tr key={`${block.chain}-${block.blockNumber}`}>
                                        <td className="font-semibold">
                                            <Link
                                                href={`/blocks/${block.chain}/${block.blockNumber}`}
                                                className="text-primary-400 hover:underline"
                                            >
                                                #{block.blockNumber?.toLocaleString()}
                                            </Link>
                                        </td>
                                        <td className="hash-display text-slate-400">
                                            {block.blockHash?.slice(0, 16)}...
                                        </td>
                                        <td>{block.txCount ?? 0}</td>
                                        <td className="hash-display text-slate-400">
                                            {block.miner?.slice(0, 12) || '-'}...
                                        </td>
                                        <td>{block.gasUsed?.toLocaleString() || '-'}</td>
                                        <td className="text-slate-400">
                                            {formatTime(block.timestamp)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default function BlocksPage() {
    const [chainFilter, setChainFilter] = useState<'All' | 'ETH' | 'BTC'>('All');

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Blocks</h1>
                    <p className="text-slate-400 mt-1">Browse all indexed blocks</p>
                </div>

                {/* Chain Filter Toggle */}
                <div className="flex bg-slate-800/50 p-1 rounded-lg h-fit">
                    {(['All', 'ETH', 'BTC'] as const).map((c) => (
                        <button
                            key={c}
                            onClick={() => setChainFilter(c)}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${chainFilter === c
                                    ? 'bg-primary-600 text-white shadow-lg'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            {c}
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-10">
                {(chainFilter === 'All' || chainFilter === 'ETH') && (
                    <BlockSection chain="ETH" />
                )}

                {(chainFilter === 'All' || chainFilter === 'BTC') && (
                    <BlockSection chain="BTC" />
                )}
            </div>
        </div>
    );
}

