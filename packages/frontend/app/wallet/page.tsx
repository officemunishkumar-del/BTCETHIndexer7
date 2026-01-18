'use client';

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const fetcher = (url: string) => fetch(`${API_URL}${url}`).then(res => res.json());

interface WalletInfo {
    address: string;
    chain: 'ETH' | 'BTC';
    isContract?: boolean;
    txCount: number;
    riskScore?: number;
}

interface WalletSummary {
    summary: string;
    activityLevel: 'low' | 'medium' | 'high';
    patterns?: string[];
}

interface Transaction {
    txHash: string;
    fromAddress?: string;
    toAddress?: string;
    timestamp: string;
}

export default function WalletPage() {
    const [address, setAddress] = useState('');
    const [searchAddress, setSearchAddress] = useState('');

    const { data: walletInfo, isLoading: infoLoading, error: infoError } = useSWR<WalletInfo>(
        searchAddress ? `/api/wallet/${searchAddress}` : null,
        fetcher
    );

    const { data: transactions, isLoading: txLoading } = useSWR(
        searchAddress ? `/api/wallet/${searchAddress}/transactions?limit=20` : null,
        fetcher
    );

    const { data: summary, isLoading: summaryLoading } = useSWR<WalletSummary>(
        searchAddress ? `/api/wallet/${searchAddress}/summary` : null,
        fetcher
    );

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (address.trim()) {
            setSearchAddress(address.trim());
        }
    };

    const txList: Transaction[] = Array.isArray(transactions?.transactions)
        ? transactions.transactions
        : [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Wallet Explorer</h1>
                <p className="text-slate-400 mt-1">Search and analyze wallet addresses</p>
            </div>

            {/* Search Form */}
            <form onSubmit={handleSearch} className="flex gap-4">
                <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter ETH or BTC address..."
                    className="input flex-1"
                />
                <button
                    type="submit"
                    className="btn btn-primary px-6"
                >
                    Search
                </button>
            </form>

            {searchAddress && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Wallet Info */}
                    <div className="glass rounded-xl p-6">
                        <h3 className="text-lg font-semibold mb-4">Wallet Info</h3>
                        {infoLoading ? (
                            <div className="animate-pulse space-y-3">
                                <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                                <div className="h-4 bg-slate-700 rounded w-1/2"></div>
                            </div>
                        ) : infoError ? (
                            <p className="text-red-400">Failed to load wallet info</p>
                        ) : walletInfo ? (
                            <div className="space-y-4">
                                <div>
                                    <p className="text-xs text-slate-400">Address</p>
                                    <p className="hash-display text-sm break-all">{walletInfo.address}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-slate-400">Chain</p>
                                        <span className={`px-2 py-1 rounded text-xs inline-block mt-1 ${walletInfo.chain === 'ETH' ? 'chain-eth' : 'chain-btc'
                                            }`}>
                                            {walletInfo.chain}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-400">Type</p>
                                        <p className="font-medium">
                                            {walletInfo.isContract ? 'Contract' : 'EOA'}
                                        </p>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-400">Total Transactions</p>
                                    <p className="text-2xl font-bold">{walletInfo.txCount?.toLocaleString() ?? 0}</p>
                                </div>
                                {walletInfo.riskScore != null && (
                                    <div>
                                        <p className="text-xs text-slate-400">Risk Score</p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <div className="flex-1 bg-slate-700 rounded-full h-2">
                                                <div
                                                    className={`h-2 rounded-full ${walletInfo.riskScore > 0.7 ? 'bg-red-500' :
                                                            walletInfo.riskScore > 0.4 ? 'bg-yellow-500' : 'bg-green-500'
                                                        }`}
                                                    style={{ width: `${walletInfo.riskScore * 100}%` }}
                                                ></div>
                                            </div>
                                            <span className="text-sm">{(walletInfo.riskScore * 100).toFixed(0)}%</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-slate-400">Address not found</p>
                        )}
                    </div>

                    {/* AI Summary */}
                    <div className="glass rounded-xl p-6">
                        <h3 className="text-lg font-semibold mb-4">
                            <span className="mr-2">🤖</span>
                            AI Summary
                        </h3>
                        {summaryLoading ? (
                            <div className="animate-pulse space-y-3">
                                <div className="h-4 bg-slate-700 rounded w-full"></div>
                                <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                            </div>
                        ) : summary ? (
                            <div className="space-y-4">
                                <p className="text-slate-300">{summary.summary}</p>
                                <div>
                                    <p className="text-xs text-slate-400 mb-2">Activity Level</p>
                                    <span className={`px-3 py-1 rounded-full text-sm ${summary.activityLevel === 'high' ? 'bg-red-500/20 text-red-400' :
                                            summary.activityLevel === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                                                'bg-green-500/20 text-green-400'
                                        }`}>
                                        {summary.activityLevel}
                                    </span>
                                </div>
                                {summary.patterns && summary.patterns.length > 0 && (
                                    <div>
                                        <p className="text-xs text-slate-400 mb-2">Detected Patterns</p>
                                        <div className="flex flex-wrap gap-2">
                                            {summary.patterns.map((pattern, i) => (
                                                <span key={i} className="px-2 py-1 bg-slate-700 rounded text-xs">
                                                    {pattern}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-slate-400">No summary available</p>
                        )}
                    </div>

                    {/* Recent Transactions */}
                    <div className="glass rounded-xl p-6">
                        <h3 className="text-lg font-semibold mb-4">Recent Transactions</h3>
                        {txLoading ? (
                            <div className="animate-pulse space-y-3">
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="h-12 bg-slate-700 rounded"></div>
                                ))}
                            </div>
                        ) : txList.length > 0 ? (
                            <div className="space-y-2 max-h-80 overflow-y-auto">
                                {txList.slice(0, 10).map((tx) => (
                                    <Link
                                        key={tx.txHash}
                                        href={`/transactions/${tx.txHash}`}
                                        className="block p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition"
                                    >
                                        <div className="flex justify-between items-center">
                                            <span className="hash-display text-primary-400 text-sm">
                                                {tx.txHash?.slice(0, 12)}...
                                            </span>
                                            <span className={`text-xs ${tx.fromAddress?.toLowerCase() === searchAddress.toLowerCase()
                                                    ? 'text-red-400' : 'text-green-400'
                                                }`}>
                                                {tx.fromAddress?.toLowerCase() === searchAddress.toLowerCase() ? 'OUT' : 'IN'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {new Date(tx.timestamp).toLocaleString()}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <p className="text-slate-400">No transactions found</p>
                        )}
                    </div>
                </div>
            )}

            {!searchAddress && (
                <div className="text-center py-20 text-slate-400">
                    <span className="text-6xl mb-4 block opacity-50">👛</span>
                    <p className="text-lg">Enter an address above to explore wallet details</p>
                </div>
            )}
        </div>
    );
}
