'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const fetcher = (url: string) => fetch(`${API_URL}${url}`).then(res => res.json());

interface Transaction {
    id: number;
    chain: 'ETH' | 'BTC';
    txHash: string;
    blockNumber: number;
    fromAddress?: string;
    toAddress?: string;
    value: string;
    timestamp: string;
}

const TransactionSection = ({ chain, limit = 50 }: { chain: 'ETH' | 'BTC', limit?: number }) => {
    const { data, isLoading, error } = useSWR(
        `/api/transactions?chain=${chain}&limit=${limit}`,
        fetcher,
        { refreshInterval: 5000 }
    );

    const transactions: Transaction[] = Array.isArray(data) ? data : [];

    const formatValue = (value: string | undefined, txChain: string) => {
        if (!value) return '0';
        try {
            if (txChain === 'ETH') {
                const eth = parseFloat(value) / 1e18;
                return `${eth.toFixed(4)} ETH`;
            }
            const btc = parseFloat(value) / 1e8;
            return `${btc.toFixed(8)} BTC`;
        } catch {
            return value;
        }
    };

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
                <h2 className="text-xl font-semibold">{chain === 'ETH' ? 'Ethereum' : 'Bitcoin'} Transactions</h2>
            </div>

            <div className="glass rounded-xl overflow-hidden">
                {isLoading ? (
                    <div className="p-12 text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                        <p className="text-slate-400 mt-4">Loading {chain} transactions...</p>
                    </div>
                ) : error ? (
                    <div className="p-12 text-center">
                        <span className="text-4xl block mb-4">⚠️</span>
                        <p className="text-red-400">Failed to load {chain} transactions</p>
                    </div>
                ) : transactions.length === 0 ? (
                    <div className="p-12 text-center">
                        <span className="text-6xl block mb-4 opacity-50">💸</span>
                        <p className="text-slate-400 text-lg">No {chain} transactions indexed yet</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Hash</th>
                                    <th>Block</th>
                                    <th>From</th>
                                    <th>To</th>
                                    <th>Value</th>
                                    <th>Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.map((tx) => (
                                    <tr key={tx.txHash}>
                                        <td className="hash-display">
                                            <Link
                                                href={`/transactions/${tx.txHash}`}
                                                className="text-primary-400 hover:underline"
                                            >
                                                {tx.txHash?.slice(0, 14)}...
                                            </Link>
                                        </td>
                                        <td>#{tx.blockNumber?.toLocaleString()}</td>
                                        <td className="hash-display text-slate-400">
                                            {tx.fromAddress ? (
                                                <Link
                                                    href={`/wallet/${tx.fromAddress}`}
                                                    className="hover:text-primary-400"
                                                >
                                                    {tx.fromAddress.slice(0, 10)}...
                                                </Link>
                                            ) : '-'}
                                        </td>
                                        <td className="hash-display text-slate-400">
                                            {tx.toAddress ? (
                                                <Link
                                                    href={`/wallet/${tx.toAddress}`}
                                                    className="hover:text-primary-400"
                                                >
                                                    {tx.toAddress.slice(0, 10)}...
                                                </Link>
                                            ) : (
                                                <span className={`${tx.chain === 'ETH' ? 'text-green-400' : 'text-orange-400'} text-xs font-medium`}>
                                                    {tx.chain === 'ETH' ? 'Contract Create' : 'Coinbase Reward'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="hash-display font-medium">
                                            {formatValue(tx.value, tx.chain)}
                                        </td>
                                        <td className="text-slate-400 text-sm">
                                            {formatTime(tx.timestamp)}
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

export default function TransactionsPage() {
    const [chainFilter, setChainFilter] = useState<'All' | 'ETH' | 'BTC'>('All');

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Transactions</h1>
                    <p className="text-slate-400 mt-1">Browse all indexed transactions</p>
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
                    <TransactionSection chain="ETH" />
                )}

                {(chainFilter === 'All' || chainFilter === 'BTC') && (
                    <TransactionSection chain="BTC" />
                )}
            </div>
        </div>
    );
}

