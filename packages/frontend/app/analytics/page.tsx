'use client';

import React, { useState } from 'react';
import useSWR from 'swr';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const fetcher = (url: string) => fetch(`${API_URL}${url}`).then(res => res.json());

interface NetworkStats {
    totalBlocks: number;
    totalTransactions: number;
    totalAddresses: number;
    latestBlock: number;
    avgBlockTime: number;
    avgTxPerBlock?: number;
}

interface TimeSeriesData {
    timestamp: string;
    value: number;
}

export default function AnalyticsPage() {
    const [chain, setChain] = useState<'All' | 'ETH' | 'BTC'>('All');
    const { data: ethStats, error: ethError } = useSWR<NetworkStats>('/api/analytics/stats/ETH', fetcher);
    const { data: btcStats, error: btcError } = useSWR<NetworkStats>('/api/analytics/stats/BTC', fetcher);
    const { data: ethVolume } = useSWR<TimeSeriesData[]>('/api/analytics/volume/ETH?limit=24', fetcher);
    const { data: btcVolume } = useSWR<TimeSeriesData[]>('/api/analytics/volume/BTC?limit=24', fetcher);

    const renderChart = (data: TimeSeriesData[] | undefined, color: string) => {
        if (!data || !Array.isArray(data) || data.length === 0) {
            return (
                <div className="h-32 flex items-center justify-center text-slate-500 text-sm">
                    No data available
                </div>
            );
        }

        const maxValue = Math.max(...data.map(d => d.value ?? 0));
        const minValue = Math.min(...data.map(d => d.value ?? 0));
        const range = maxValue - minValue || 1;

        return (
            <div className="flex items-end gap-1 h-32">
                {data.map((point, i) => (
                    <div
                        key={i}
                        className={`flex-1 ${color} rounded-t opacity-80 hover:opacity-100 transition-all cursor-pointer`}
                        style={{
                            height: `${Math.max(10, ((point.value - minValue) / range) * 100)}%`,
                        }}
                        title={`${new Date(point.timestamp).toLocaleTimeString()}: ${point.value} txs`}
                    />
                ))}
            </div>
        );
    };

    const isLoading = !ethStats && !ethError && !btcStats && !btcError;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">
                        <span className="mr-2">📈</span>
                        Analytics
                    </h1>
                    <p className="text-slate-400 mt-1">Blockchain statistics and trends</p>
                </div>

                <div className="flex bg-slate-800/50 p-1 rounded-lg h-fit">
                    {(['All', 'ETH', 'BTC'] as const).map((c) => (
                        <button
                            key={c}
                            onClick={() => setChain(c)}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${chain === c
                                ? 'bg-primary-600 text-white shadow-lg'
                                : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            {c}
                        </button>
                    ))}
                </div>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-20">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                </div>
            ) : (
                <>
                    {/* Stats Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* ETH Stats */}
                        {(chain === 'All' || chain === 'ETH') && (
                            <div className={`glass rounded-xl p-6 ${chain === 'ETH' ? 'md:col-span-2' : ''}`}>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-12 h-12 rounded-xl chain-eth flex items-center justify-center text-2xl">
                                        Ξ
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-semibold">Ethereum</h2>
                                        <p className="text-sm text-slate-400">Network Statistics</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                    <div>
                                        <p className="text-3xl font-bold text-eth">
                                            {ethStats?.totalBlocks?.toLocaleString() ?? '0'}
                                        </p>
                                        <p className="text-sm text-slate-400">Indexed Blocks</p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold">
                                            {ethStats?.totalTransactions?.toLocaleString() ?? '0'}
                                        </p>
                                        <p className="text-sm text-slate-400">Transactions</p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold">
                                            {ethStats?.totalAddresses?.toLocaleString() ?? '0'}
                                        </p>
                                        <p className="text-sm text-slate-400">Unique Addresses</p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold">
                                            {ethStats?.avgBlockTime?.toFixed(1) ?? '0'}s
                                        </p>
                                        <p className="text-sm text-slate-400">Avg Block Time</p>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <p className="text-sm text-slate-400 mb-2">Transaction Volume (24h)</p>
                                    {renderChart(ethVolume, 'bg-eth')}
                                </div>
                            </div>
                        )}

                        {/* BTC Stats */}
                        {(chain === 'All' || chain === 'BTC') && (
                            <div className={`glass rounded-xl p-6 ${chain === 'BTC' ? 'md:col-span-2' : ''}`}>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-12 h-12 rounded-xl chain-btc flex items-center justify-center text-2xl">
                                        ₿
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-semibold">Bitcoin</h2>
                                        <p className="text-sm text-slate-400">Network Statistics</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                                    <div>
                                        <p className="text-3xl font-bold text-btc">
                                            {btcStats?.totalBlocks?.toLocaleString() ?? '0'}
                                        </p>
                                        <p className="text-sm text-slate-400">Indexed Blocks</p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold">
                                            {btcStats?.totalTransactions?.toLocaleString() ?? '0'}
                                        </p>
                                        <p className="text-sm text-slate-400">Transactions</p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold">
                                            {btcStats?.totalAddresses?.toLocaleString() ?? '0'}
                                        </p>
                                        <p className="text-sm text-slate-400">Unique Addresses</p>
                                    </div>
                                    <div>
                                        <p className="text-3xl font-bold">
                                            {btcStats?.avgBlockTime?.toFixed(0) ?? '0'}s
                                        </p>
                                        <p className="text-sm text-slate-400">Avg Block Time</p>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <p className="text-sm text-slate-400 mb-2">Transaction Volume (24h)</p>
                                    {renderChart(btcVolume, 'bg-btc')}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Comparison Table */}
                    {chain === 'All' && (
                        <div className="glass rounded-xl p-6">
                            <h3 className="text-lg font-semibold mb-4">Network Comparison</h3>
                            <div className="overflow-x-auto">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Metric</th>
                                            <th>Ethereum</th>
                                            <th>Bitcoin</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>Latest Block</td>
                                            <td>#{ethStats?.latestBlock?.toLocaleString() ?? 'N/A'}</td>
                                            <td>#{btcStats?.latestBlock?.toLocaleString() ?? 'N/A'}</td>
                                        </tr>
                                        <tr>
                                            <td>Indexed Blocks</td>
                                            <td>{ethStats?.totalBlocks?.toLocaleString() ?? '0'}</td>
                                            <td>{btcStats?.totalBlocks?.toLocaleString() ?? '0'}</td>
                                        </tr>
                                        <tr>
                                            <td>Total Transactions</td>
                                            <td>{ethStats?.totalTransactions?.toLocaleString() ?? '0'}</td>
                                            <td>{btcStats?.totalTransactions?.toLocaleString() ?? '0'}</td>
                                        </tr>
                                        <tr>
                                            <td>Avg Tx per Block</td>
                                            <td>{ethStats?.avgTxPerBlock?.toFixed(1) ?? '0'}</td>
                                            <td>{btcStats?.avgTxPerBlock?.toFixed(1) ?? '0'}</td>
                                        </tr>
                                        <tr>
                                            <td>Block Time</td>
                                            <td>{ethStats?.avgBlockTime?.toFixed(1) ?? '0'}s</td>
                                            <td>{btcStats?.avgBlockTime?.toFixed(0) ?? '0'}s</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
