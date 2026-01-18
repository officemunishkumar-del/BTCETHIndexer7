'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import useSWR from 'swr';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const fetcher = (url: string) => fetch(url).then(res => res.json());

interface Block {
    id: number;
    chain: 'ETH' | 'BTC';
    blockNumber: number;
    blockHash: string;
    parentHash: string;
    timestamp: Date;
    txCount: number;
    miner: string | null;
    difficulty: string | null;
    totalDifficulty: string | null;
    size: number | null;
    gasLimit: number | null;
    gasUsed: number | null;
    nonce: string | null;
    rawData?: Record<string, unknown>;
}

interface Transaction {
    txHash: string;
    fromAddress: string | null;
    toAddress: string | null;
    value: string;
    timestamp: Date;
}

function formatTime(timestamp: Date | string | null) {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleString();
}

export default function BlockDetailPage() {
    const params = useParams();
    const chain = (params.chain as string)?.toUpperCase() as 'ETH' | 'BTC';
    const blockNumber = params.number as string;

    const { data: block, isLoading, error } = useSWR<Block>(
        chain && blockNumber ? `${API_URL}/api/blocks/${chain}/${blockNumber}` : null,
        fetcher
    );

    const { data: transactions } = useSWR<Transaction[]>(
        chain && blockNumber ? `${API_URL}/api/transactions/block/${blockNumber}?chain=${chain}` : null,
        fetcher
    );

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (error || !block) {
        return (
            <div className="glass rounded-xl p-8 text-center">
                <span className="text-6xl mb-4 block">🧱</span>
                <h2 className="text-2xl font-bold mb-2">Block Not Found</h2>
                <p className="text-slate-400 mb-4">Block #{blockNumber} on {chain} was not found.</p>
                <Link href="/blocks" className="text-primary-400 hover:underline">
                    ← Back to Blocks
                </Link>
            </div>
        );
    }

    const txList = Array.isArray(transactions) ? transactions : [];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <Link href="/blocks" className="text-slate-400 hover:text-white">
                            ← Blocks
                        </Link>
                    </div>
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <span className={`px-3 py-1 rounded text-sm font-medium ${block.chain === 'ETH' ? 'chain-eth' : 'chain-btc'
                            }`}>
                            {block.chain}
                        </span>
                        Block #{block.blockNumber?.toLocaleString()}
                    </h1>
                </div>
            </div>

            {/* Block Hash Card */}
            <div className="glass rounded-xl p-6">
                <h2 className="text-lg font-semibold mb-4">Block Hash</h2>
                <code className="text-primary-400 text-sm break-all block bg-slate-800/50 p-3 rounded-lg">
                    {block.blockHash}
                </code>
            </div>

            {/* Main Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Overview */}
                <div className="glass rounded-xl p-6 space-y-4">
                    <h2 className="text-lg font-semibold border-b border-slate-700 pb-2">Overview</h2>

                    <div className="flex justify-between">
                        <span className="text-slate-400">Timestamp</span>
                        <span>{formatTime(block.timestamp)}</span>
                    </div>

                    <div className="flex justify-between">
                        <span className="text-slate-400">Transactions</span>
                        <span className="font-medium">{block.txCount}</span>
                    </div>

                    {block.size && (
                        <div className="flex justify-between">
                            <span className="text-slate-400">Size</span>
                            <span>{(block.size / 1024).toFixed(2)} KB</span>
                        </div>
                    )}
                </div>

                {/* Mining Info */}
                <div className="glass rounded-xl p-6 space-y-4">
                    <h2 className="text-lg font-semibold border-b border-slate-700 pb-2">Mining</h2>

                    {block.miner && (
                        <div>
                            <span className="text-slate-400 text-sm block mb-1">Miner</span>
                            <Link
                                href={`/wallet/${block.miner}`}
                                className="text-primary-400 hover:underline text-sm break-all"
                            >
                                {block.miner}
                            </Link>
                        </div>
                    )}

                    {block.difficulty && (
                        <div className="flex justify-between">
                            <span className="text-slate-400">Difficulty</span>
                            <span className="text-sm">{Number(block.difficulty).toExponential(2)}</span>
                        </div>
                    )}

                    {block.nonce && (
                        <div className="flex justify-between">
                            <span className="text-slate-400">Nonce</span>
                            <span className="text-sm font-mono">{block.nonce.slice(0, 18)}...</span>
                        </div>
                    )}
                </div>

                {/* Gas Info (ETH only) */}
                {block.chain === 'ETH' && (
                    <div className="glass rounded-xl p-6 space-y-4">
                        <h2 className="text-lg font-semibold border-b border-slate-700 pb-2">Gas</h2>

                        {block.gasUsed && (
                            <div className="flex justify-between">
                                <span className="text-slate-400">Gas Used</span>
                                <span>{block.gasUsed.toLocaleString()}</span>
                            </div>
                        )}

                        {block.gasLimit && (
                            <div className="flex justify-between">
                                <span className="text-slate-400">Gas Limit</span>
                                <span>{block.gasLimit.toLocaleString()}</span>
                            </div>
                        )}

                        {block.gasUsed && block.gasLimit && (
                            <div className="flex justify-between">
                                <span className="text-slate-400">Usage</span>
                                <span>{((block.gasUsed / block.gasLimit) * 100).toFixed(1)}%</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Parent Hash */}
            {block.parentHash && (
                <div className="glass rounded-xl p-6">
                    <h2 className="text-lg font-semibold mb-4">Parent Hash</h2>
                    <Link
                        href={`/blocks/${block.chain}/${block.blockNumber - 1}`}
                        className="text-primary-400 hover:underline text-sm break-all"
                    >
                        {block.parentHash}
                    </Link>
                </div>
            )}

            {/* Transactions */}
            {txList.length > 0 && (
                <div className="glass rounded-xl p-6">
                    <h2 className="text-lg font-semibold mb-4">Transactions ({txList.length})</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="text-left text-slate-400 text-sm">
                                    <th className="pb-3">Hash</th>
                                    <th className="pb-3">From</th>
                                    <th className="pb-3">To</th>
                                    <th className="pb-3">Value</th>
                                </tr>
                            </thead>
                            <tbody>
                                {txList.slice(0, 20).map((tx, idx) => (
                                    <tr key={idx} className="border-t border-slate-800">
                                        <td className="py-3">
                                            <Link
                                                href={`/transactions/${tx.txHash}`}
                                                className="text-primary-400 hover:underline text-sm"
                                            >
                                                {tx.txHash?.slice(0, 16)}...
                                            </Link>
                                        </td>
                                        <td className="py-3 text-sm text-slate-400">
                                            {tx.fromAddress?.slice(0, 12) || '-'}...
                                        </td>
                                        <td className="py-3 text-sm text-slate-400">
                                            {tx.toAddress?.slice(0, 12) || 'Contract'}...
                                        </td>
                                        <td className="py-3 text-sm">
                                            {(Number(tx.value) / (block.chain === 'ETH' ? 1e18 : 1e8)).toFixed(4)} {block.chain === 'ETH' ? 'ETH' : 'BTC'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {txList.length > 20 && (
                            <p className="text-sm text-slate-400 text-center mt-4">
                                ... and {txList.length - 20} more transactions
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* Raw Data */}
            {block.rawData && (
                <details className="glass rounded-xl p-6">
                    <summary className="cursor-pointer text-lg font-semibold">Raw Block Data</summary>
                    <pre className="mt-4 text-xs text-slate-400 overflow-x-auto bg-slate-800/50 p-4 rounded-lg max-h-96">
                        {JSON.stringify(block.rawData, null, 2)}
                    </pre>
                </details>
            )}
        </div>
    );
}
