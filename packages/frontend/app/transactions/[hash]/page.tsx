'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import useSWR from 'swr';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const fetcher = (url: string) => fetch(url).then(res => res.json());

interface Transaction {
    id: number;
    chain: 'ETH' | 'BTC';
    txHash: string;
    blockHash: string;
    blockNumber: number;
    fromAddress: string | null;
    toAddress: string | null;
    value: string;
    gasUsed: number | null;
    fee: string | null;
    timestamp: Date;
    rawData?: Record<string, unknown>;
    logs?: Log[];
}

interface Log {
    id: number;
    logIndex: number;
    address: string;
    topics: string[];
    data: string;
}

function formatTime(timestamp: Date | string | null) {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleString();
}

function formatValue(value: string | null, chain: 'ETH' | 'BTC') {
    if (!value || value === '0') return '0';
    const num = BigInt(value);
    if (chain === 'ETH') {
        // Convert wei to ETH
        const eth = Number(num) / 1e18;
        return eth.toFixed(6) + ' ETH';
    } else {
        // Convert satoshis to BTC
        const btc = Number(num) / 1e8;
        return btc.toFixed(8) + ' BTC';
    }
}

export default function TransactionDetailPage() {
    const params = useParams();
    const hash = params.hash as string;

    const { data: tx, isLoading, error } = useSWR<Transaction>(
        hash ? `${API_URL}/api/transactions/${hash}` : null,
        fetcher
    );

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (error || !tx) {
        return (
            <div className="glass rounded-xl p-8 text-center">
                <span className="text-6xl mb-4 block">🔍</span>
                <h2 className="text-2xl font-bold mb-2">Transaction Not Found</h2>
                <p className="text-slate-400 mb-4">The transaction with hash {hash?.slice(0, 20)}... was not found.</p>
                <Link href="/transactions" className="text-primary-400 hover:underline">
                    ← Back to Transactions
                </Link>
            </div>
        );
    }

    const isCoinbase = tx.chain === 'BTC' && !tx.fromAddress;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <Link href="/transactions" className="text-slate-400 hover:text-white">
                            ← Transactions
                        </Link>
                    </div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <span className={`px-3 py-1 rounded text-sm font-medium ${tx.chain === 'ETH' ? 'chain-eth' : 'chain-btc'
                            }`}>
                            {tx.chain}
                        </span>
                        Transaction Details
                    </h1>
                </div>
            </div>

            {/* Transaction Hash Card */}
            <div className="glass rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4">Transaction Hash</h2>
                <code className="text-primary-400 text-sm break-all block bg-slate-800/50 p-3 rounded-lg">
                    {tx.txHash}
                </code>
            </div>

            {/* Main Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="glass rounded-xl p-6 space-y-4">
                    <h2 className="text-lg font-semibold border-b border-slate-700 pb-2">Overview</h2>

                    <div className="flex justify-between">
                        <span className="text-slate-400">Status</span>
                        <span className="text-green-400 font-medium">✓ Confirmed</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-slate-400">Block</span>
                        <Link
                            href={`/blocks/${tx.chain}/${tx.blockNumber}`}
                            className="text-primary-400 hover:underline"
                        >
                            #{tx.blockNumber?.toLocaleString()}
                        </Link>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-slate-400">Timestamp</span>
                        <span>{formatTime(tx.timestamp)}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-slate-400">Value</span>
                        <span className="font-medium">{formatValue(tx.value, tx.chain)}</span>
                    </div>

                    {tx.fee && (
                        <div className="flex justify-between">
                            <span className="text-slate-400">Fee</span>
                            <span>{formatValue(tx.fee, tx.chain)}</span>
                        </div>
                    )}

                    {tx.gasUsed && tx.chain === 'ETH' && (
                        <div className="flex justify-between">
                            <span className="text-slate-400">Gas Used</span>
                            <span>{tx.gasUsed.toLocaleString()}</span>
                        </div>
                    )}
                </div>

                {/* Right Column - From/To */}
                <div className="glass rounded-xl p-6 space-y-4">
                    <h2 className="text-lg font-semibold border-b border-slate-700 pb-2">Parties</h2>

                    <div>
                        <span className="text-slate-400 text-sm block mb-1">From</span>
                        {tx.fromAddress ? (
                            <Link
                                href={`/wallet/${tx.fromAddress}`}
                                className="text-primary-400 hover:underline text-sm break-all"
                            >
                                {tx.fromAddress}
                            </Link>
                        ) : (
                            <span className="text-yellow-400 text-sm">
                                {isCoinbase ? '🏆 Coinbase (Block Reward)' : 'N/A'}
                            </span>
                        )}
                    </div>

                    <div className="text-center text-2xl text-slate-500">↓</div>

                    <div>
                        <span className="text-slate-400 text-sm block mb-1">To</span>
                        {tx.toAddress ? (
                            <Link
                                href={`/wallet/${tx.toAddress}`}
                                className="text-primary-400 hover:underline text-sm break-all"
                            >
                                {tx.toAddress}
                            </Link>
                        ) : (
                            <span className="text-purple-400 text-sm">
                                {tx.chain === 'ETH' ? '📜 Contract Creation' : 'N/A'}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Logs (ETH only) */}
            {tx.chain === 'ETH' && tx.logs && tx.logs.length > 0 && (
                <div className="glass rounded-xl p-6">
                    <h2 className="text-lg font-semibold mb-4">Event Logs ({tx.logs.length})</h2>
                    <div className="space-y-3">
                        {tx.logs.slice(0, 10).map((log, idx) => (
                            <div key={idx} className="bg-slate-800/50 rounded-lg p-4">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-xs text-slate-400">Log #{log.logIndex}</span>
                                    <Link
                                        href={`/wallet/${log.address}`}
                                        className="text-xs text-primary-400 hover:underline"
                                    >
                                        {log.address.slice(0, 16)}...
                                    </Link>
                                </div>
                                {log.topics && log.topics.length > 0 && (
                                    <div className="text-xs text-slate-500 break-all">
                                        Topic: {log.topics[0]?.slice(0, 32)}...
                                    </div>
                                )}
                            </div>
                        ))}
                        {tx.logs.length > 10 && (
                            <p className="text-sm text-slate-400 text-center">
                                ... and {tx.logs.length - 10} more logs
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* Raw Data */}
            {tx.rawData && (
                <details className="glass rounded-xl p-6">
                    <summary className="cursor-pointer text-lg font-semibold">Raw Transaction Data</summary>
                    <pre className="mt-4 text-xs text-slate-400 overflow-x-auto bg-slate-800/50 p-4 rounded-lg max-h-96">
                        {JSON.stringify(tx.rawData, null, 2)}
                    </pre>
                </details>
            )}
        </div>
    );
}
