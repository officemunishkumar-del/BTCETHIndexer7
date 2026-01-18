'use client';

import React from 'react';
import useSWR from 'swr';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const fetcher = (url: string) => fetch(`${API_URL}${url}`).then(res => res.json());

interface NetworkStats {
    chain: string;
    totalBlocks: number;
    totalTransactions: number;
    totalAddresses: number;
    latestBlock: number;
    avgBlockTime: number;
}

interface Block {
    id: number;
    chain: string;
    blockNumber: number;
    blockHash: string;
    timestamp: string;
    txCount: number;
}

interface Transaction {
    id: number;
    chain: string;
    txHash: string;
    fromAddress: string;
    toAddress: string;
    value: string;
    timestamp: string;
}

interface IndexerState {
    chain: string;
    status: string;
    lastIndexedBlock: number;
}

interface DashboardData {
    eth: NetworkStats;
    btc: NetworkStats;
    recentBlocks: Block[];
    recentTransactions: Transaction[];
    indexerStatus: IndexerState[];
}

export default function Dashboard() {

    const { data: dashboard, error, isLoading } = useSWR<DashboardData>(
        '/api/analytics/dashboard',
        fetcher,
        { refreshInterval: 5000 }
    );

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
                    <p className="text-slate-400 mt-4">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-12">
                <span className="text-6xl block mb-4">⚠️</span>
                <p className="text-red-400 text-lg">Failed to load dashboard data</p>
                <p className="text-slate-500 text-sm mt-2">Make sure the API is running at {API_URL}</p>
            </div>
        );
    }

    const eth = dashboard?.eth;
    const btc = dashboard?.btc;

    const recentBlocks = dashboard?.recentBlocks ?? [];
    const recentTxs = dashboard?.recentTransactions ?? [];

    const indexerStatus = dashboard?.indexerStatus ?? [];



    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Dashboard</h1>
                    <p className="text-slate-400 mt-1">Real-time blockchain analytics</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 live-indicator"></span>
                    <span className="text-sm text-slate-400">Live</span>
                </div>
            </div>

            {/* Network Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Ethereum Card */}
                <div className="glass rounded-xl p-6 card-hover">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg chain-eth flex items-center justify-center text-xl font-bold">
                            Ξ
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">Ethereum</h2>
                            <p className="text-xs text-slate-400">
                                Latest: #{eth?.latestBlock?.toLocaleString() ?? '0'}
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-2xl font-bold text-eth">
                                {eth?.totalBlocks?.toLocaleString() ?? '0'}
                            </p>
                            <p className="text-xs text-slate-400">Total Blocks</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold">
                                {eth?.totalTransactions?.toLocaleString() ?? '0'}
                            </p>
                            <p className="text-xs text-slate-400">Transactions</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold">
                                {eth?.totalAddresses?.toLocaleString() ?? '0'}
                            </p>
                            <p className="text-xs text-slate-400">Addresses</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold">
                                {eth?.avgBlockTime?.toFixed(1) ?? '0'}s
                            </p>
                            <p className="text-xs text-slate-400">Avg Block Time</p>
                        </div>
                    </div>
                </div>

                {/* Bitcoin Card */}
                <div className="glass rounded-xl p-6 card-hover">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg chain-btc flex items-center justify-center text-xl font-bold">
                            ₿
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">Bitcoin</h2>
                            <p className="text-xs text-slate-400">
                                Latest: #{btc?.latestBlock?.toLocaleString() ?? '0'}
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-2xl font-bold text-btc">
                                {btc?.totalBlocks?.toLocaleString() ?? '0'}
                            </p>
                            <p className="text-xs text-slate-400">Total Blocks</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold">
                                {btc?.totalTransactions?.toLocaleString() ?? '0'}
                            </p>
                            <p className="text-xs text-slate-400">Transactions</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold">
                                {btc?.totalAddresses?.toLocaleString() ?? '0'}
                            </p>
                            <p className="text-xs text-slate-400">Addresses</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold">
                                {btc?.avgBlockTime?.toFixed(0) ?? '0'}s
                            </p>
                            <p className="text-xs text-slate-400">Avg Block Time</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Data Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Blocks */}
                <div className="glass rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">Recent Blocks</h3>
                        <Link href="/blocks" className="text-sm text-primary-400 hover:underline">
                            View all →
                        </Link>
                    </div>
                    {recentBlocks.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Chain</th>
                                        <th>Block</th>
                                        <th>Txs</th>
                                        <th>Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentBlocks.slice(0, 5).map((block) => (
                                        <tr key={block.id}>
                                            <td>
                                                <span className={`px-2 py-1 rounded text-xs font-medium ${block.chain === 'ETH' ? 'chain-eth' : 'chain-btc'
                                                    }`}>
                                                    {block.chain}
                                                </span>
                                            </td>
                                            <td className="hash-display">
                                                #{block.blockNumber?.toLocaleString()}
                                            </td>
                                            <td>{block.txCount ?? 0}</td>
                                            <td className="text-slate-400 text-sm">
                                                {new Date(block.timestamp).toLocaleTimeString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-8 text-slate-500">
                            <p>No blocks indexed yet</p>
                        </div>
                    )}
                </div>

                {/* Recent Transactions */}
                <div className="glass rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold">Recent Transactions</h3>
                        <Link href="/transactions" className="text-sm text-primary-400 hover:underline">
                            View all →
                        </Link>
                    </div>
                    {recentTxs.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Chain</th>
                                        <th>Hash</th>
                                        <th>From → To</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentTxs.slice(0, 5).map((tx) => (
                                        <tr key={tx.id}>
                                            <td>
                                                <span className={`px-2 py-1 rounded text-xs font-medium ${tx.chain === 'ETH' ? 'chain-eth' : 'chain-btc'
                                                    }`}>
                                                    {tx.chain}
                                                </span>
                                            </td>
                                            <td className="hash-display">
                                                <Link
                                                    href={`/transactions/${tx.txHash}`}
                                                    className="text-primary-400 hover:underline"
                                                >
                                                    {tx.txHash?.slice(0, 10)}...
                                                </Link>
                                            </td>
                                            <td className="hash-display text-sm text-slate-400">
                                                {tx.fromAddress?.slice(0, 8)}... → {tx.toAddress?.slice(0, 8) || 'Contract'}...
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="text-center py-8 text-slate-500">
                            <p>No transactions indexed yet</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Indexer Status */}
            <div className="glass rounded-xl p-6">
                <h3 className="text-lg font-semibold mb-4">Indexer Status</h3>
                {indexerStatus.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {indexerStatus.map((state) => (
                            <div key={state.chain} className="bg-slate-800/50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                    <span className={`font-semibold ${state.chain === 'ETH' ? 'text-eth' : 'text-btc'
                                        }`}>
                                        {state.chain} Indexer
                                    </span>
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${state.status === 'running' ? 'status-running' :
                                        state.status === 'idle' ? 'status-idle' : 'status-error'
                                        }`}>
                                        {state.status}
                                    </span>
                                </div>
                                <p className="text-sm text-slate-400 mt-2">
                                    Last block: #{state.lastIndexedBlock?.toLocaleString() ?? 0}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-6 text-slate-500">
                        <p>Indexer status not available</p>
                        <p className="text-sm mt-1">Start the indexer to begin syncing</p>
                    </div>
                )}
            </div>
        </div>
    );
}
