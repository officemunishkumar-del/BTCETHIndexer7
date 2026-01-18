'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';

const navItems = [
    { href: '/', label: 'Dashboard', icon: '📊' },
    { href: '/blocks', label: 'Blocks', icon: '📦' },
    { href: '/transactions', label: 'Transactions', icon: '💸' },
    { href: '/wallet', label: 'Wallets', icon: '👛' },
    { href: '/search', label: 'AI Search', icon: '🔍' },
    { href: '/analytics', label: 'Analytics', icon: '📈' },
];

export default function Sidebar() {
    const pathname = usePathname();

    const isActive = (href: string) => {
        if (href === '/') return pathname === '/';
        return pathname.startsWith(href);
    };

    return (
        <aside className="w-64 bg-dark-card border-r border-dark-border p-4 fixed h-full overflow-y-auto z-10">
            <div className="mb-8">
                <h1 className="text-xl font-bold gradient-text">🔗 BlockExplorer</h1>
                <p className="text-xs text-slate-500 mt-1">BTC & ETH Indexer</p>
            </div>

            <nav className="space-y-2">
                {navItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isActive(item.href)
                                ? 'bg-primary-600/20 text-primary-400 border-l-2 border-primary-400'
                                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                            }`}
                    >
                        <span className="text-lg">{item.icon}</span>
                        <span className="font-medium">{item.label}</span>
                    </Link>
                ))}
            </nav>

            <div className="absolute bottom-4 left-4 right-4">
                <div className="glass rounded-lg p-3">
                    <div className="flex items-center gap-2 text-xs">
                        <span className="w-2 h-2 rounded-full bg-green-500 live-indicator"></span>
                        <span className="text-slate-400">Live syncing</span>
                    </div>
                </div>
            </div>
        </aside>
    );
}
