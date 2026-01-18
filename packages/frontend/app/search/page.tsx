'use client';

import { useState } from 'react';
import Link from 'next/link';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface SearchResult {
    type: 'block' | 'transaction' | 'address';
    chain: 'ETH' | 'BTC';
    data: Record<string, unknown>;
    relevance: number;
}

interface AISearchResponse {
    query: string;
    interpretation: string;
    results: SearchResult[];
    suggestions: string[];
}

export default function SearchPage() {
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<AISearchResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [mode, setMode] = useState<'basic' | 'ai'>('ai');
    const [filterChain, setFilterChain] = useState<'All' | 'ETH' | 'BTC'>('All');

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;

        setIsLoading(true);
        setError(null);

        try {
            if (mode === 'ai') {
                const res = await fetch(`${API_URL}/api/search/ai`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query }),
                });

                if (!res.ok) throw new Error('Search failed');

                const data = await res.json();
                setResult(data);
            } else {
                const res = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(query)}`);

                if (!res.ok) throw new Error('Search failed');

                const data = await res.json();
                const results = Array.isArray(data) ? data : [];

                setResult({
                    query,
                    interpretation: 'Basic search',
                    results,
                    suggestions: [],
                });
            }
        } catch (err) {
            setError('Search failed. Make sure the API is running.');
            console.error('Search failed:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const exampleQueries = [
        'Find suspicious wallets',
        'Show whale addresses',
        'Latest transactions',
        'High activity wallets',
        'Smart contracts',
    ];

    const resultList = result?.results && Array.isArray(result.results) ? result.results : [];
    const filteredResults = resultList.filter(item => filterChain === 'All' || item.chain === filterChain);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">
                    <span className="mr-2">🔍</span>
                    AI-Powered Search
                </h1>
                <p className="text-slate-400 mt-1">Search using natural language or exact addresses</p>
            </div>

            {/* Mode Toggle */}
            <div className="flex gap-2">
                <button
                    onClick={() => setMode('ai')}
                    className={`px-4 py-2 rounded-lg transition font-medium ${mode === 'ai'
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                >
                    🤖 AI Search
                </button>
                <button
                    onClick={() => setMode('basic')}
                    className={`px-4 py-2 rounded-lg transition font-medium ${mode === 'basic'
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                >
                    🔎 Basic Search
                </button>
            </div>

            {/* Search Form */}
            <form onSubmit={handleSearch} className="relative">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={mode === 'ai'
                        ? "Try: 'Find suspicious wallets' or 'Show recent whale activity'"
                        : "Enter address, tx hash, or block number..."
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-6 py-4 pr-32 text-lg text-white placeholder-slate-500 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                />
                <button
                    type="submit"
                    disabled={isLoading || !query.trim()}
                    className="absolute right-3 top-1/2 -translate-y-1/2 px-6 py-2 bg-primary-600 hover:bg-primary-700 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isLoading ? 'Searching...' : 'Search'}
                </button>
            </form>

            {/* Error Message */}
            {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
                    {error}
                </div>
            )}

            {/* Example Queries */}
            {mode === 'ai' && !result && !isLoading && (
                <div className="space-y-3">
                    <p className="text-sm text-slate-400">Try these examples:</p>
                    <div className="flex flex-wrap gap-2">
                        {exampleQueries.map((q) => (
                            <button
                                key={q}
                                onClick={() => setQuery(q)}
                                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm transition"
                            >
                                {q}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="space-y-6">
                    {/* Interpretation & Filter Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        {result.interpretation && (
                            <div className="glass rounded-xl p-4 flex-1">
                                <p className="text-sm text-slate-400">AI Interpretation</p>
                                <p className="text-lg mt-1">{result.interpretation}</p>
                            </div>
                        )}

                        <div className="flex bg-slate-800/50 p-1 rounded-lg h-fit w-fit self-end">
                            {(['All', 'ETH', 'BTC'] as const).map((c) => (
                                <button
                                    key={c}
                                    onClick={() => setFilterChain(c)}
                                    className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${filterChain === c
                                        ? 'bg-primary-600 text-white shadow-lg'
                                        : 'text-slate-400 hover:text-white'
                                        }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Results Grid */}
                    {filteredResults.length > 0 ? (
                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">
                                Found {filteredResults.length} results {filterChain !== 'All' ? `on ${filterChain}` : ''}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {filteredResults.map((item, index) => (
                                    <div
                                        key={index}
                                        className="glass rounded-xl p-4 card-hover"
                                    >
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-1 rounded text-xs font-medium ${item.chain === 'ETH' ? 'chain-eth' : 'chain-btc'
                                                    }`}>
                                                    {item.chain}
                                                </span>
                                                <span className="text-xs text-slate-400 capitalize">
                                                    {item.type}
                                                </span>
                                            </div>
                                            <span className="text-xs text-slate-500">
                                                Relevance: {(item.relevance * 100).toFixed(0)}%
                                            </span>
                                        </div>

                                        {item.type === 'block' && (
                                            <Link href={`/blocks/${item.chain}/${(item.data as Record<string, unknown>).blockNumber}`} className="block">
                                                <p className="font-semibold text-primary-400">
                                                    Block #{((item.data as Record<string, unknown>).blockNumber as number)?.toLocaleString()}
                                                </p>
                                                <p className="text-sm text-slate-400 mt-1">
                                                    {(item.data as Record<string, unknown>).txCount as number} transactions
                                                </p>
                                            </Link>
                                        )}

                                        {item.type === 'transaction' && (
                                            <Link href={`/transactions/${(item.data as Record<string, unknown>).txHash}`} className="block">
                                                <p className="hash-display text-primary-400">
                                                    {((item.data as Record<string, unknown>).txHash as string)?.slice(0, 20)}...
                                                </p>
                                                <p className="text-sm text-slate-400 mt-1">
                                                    Block #{(item.data as Record<string, unknown>).blockNumber as number}
                                                </p>
                                            </Link>
                                        )}

                                        {item.type === 'address' && (
                                            <Link href={`/wallet/${(item.data as Record<string, unknown>).address}`} className="block">
                                                <p className="hash-display text-primary-400">
                                                    {((item.data as Record<string, unknown>).address as string)?.slice(0, 20)}...
                                                </p>
                                                <div className="flex gap-4 mt-2 text-sm text-slate-400">
                                                    <span>{(item.data as Record<string, unknown>).txCount as number} txs</span>
                                                    {(item.data as Record<string, unknown>).riskScore != null && (
                                                        <span className={
                                                            ((item.data as Record<string, unknown>).riskScore as number) > 0.7 ? 'text-red-400' :
                                                                ((item.data as Record<string, unknown>).riskScore as number) > 0.4 ? 'text-yellow-400' : 'text-green-400'
                                                        }>
                                                            Risk: {(((item.data as Record<string, unknown>).riskScore as number) * 100).toFixed(0)}%
                                                        </span>
                                                    )}
                                                </div>
                                            </Link>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-12 text-slate-400">
                            <span className="text-4xl block mb-4">🔍</span>
                            <p>No results found for &quot;{result.query}&quot;</p>
                        </div>
                    )}

                    {/* Suggestions */}
                    {result.suggestions && result.suggestions.length > 0 && (
                        <div className="glass rounded-xl p-4">
                            <p className="text-sm text-slate-400 mb-2">Suggestions</p>
                            <ul className="space-y-1">
                                {result.suggestions.map((s, i) => (
                                    <li key={i} className="text-sm">• {s}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
