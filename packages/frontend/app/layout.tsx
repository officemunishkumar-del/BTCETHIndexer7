import type { Metadata } from 'next';
import './globals.css';
import Sidebar from './components/Sidebar';

export const metadata: Metadata = {
    title: 'BTC & ETH Indexer - Block Explorer',
    description: 'Bitcoin and Ethereum blockchain explorer with AI-powered analytics',
    keywords: ['bitcoin', 'ethereum', 'blockchain', 'explorer', 'indexer', 'AI'],
    authors: [{ name: 'BlockExplorer' }],
    viewport: 'width=device-width, initial-scale=1',
    themeColor: '#0f172a',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className="dark">
            <head>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Fira+Code:wght@400;500&display=swap"
                    rel="stylesheet"
                />
            </head>
            <body className="min-h-screen bg-dark-bg text-white antialiased font-sans">
                <div className="flex min-h-screen">
                    <Sidebar />
                    <main className="ml-64 flex-1 p-8 overflow-x-hidden">
                        {children}
                    </main>
                </div>
            </body>
        </html>
    );
}
