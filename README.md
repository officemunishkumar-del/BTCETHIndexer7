# 🔗 Bitcoin & Ethereum Blockchain Indexer

A full-stack blockchain indexer with real-time data syncing, AI-powered analytics, and a modern dashboard.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)

## ✨ Features

- **Dual Chain Support**: Index both Ethereum and Bitcoin blockchains
- **Real-time Syncing**: Continuous block polling with 1-second intervals
- **RESTful API**: Complete API for blocks, transactions, wallets, and analytics
- **WebSocket Updates**: Real-time notifications for new blocks and transactions
- **AI-Powered Search**: Natural language queries for blockchain data
- **Modern Dashboard**: Next.js frontend with dark theme and animations
- **PostgreSQL + pgvector**: Database with vector embeddings for AI features

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────┐
│  Ethereum RPC   │     │   Bitcoin RPC   │
└────────┬────────┘     └────────┬────────┘
         │                       │
         └───────────┬───────────┘
                     │
         ┌───────────▼───────────┐
         │   Indexer Service     │
         │  (NestJS + Scheduler) │
         └───────────┬───────────┘
                     │
         ┌───────────▼───────────┐
         │     PostgreSQL        │
         │   (with pgvector)     │
         └───────────┬───────────┘
                     │
         ┌───────────▼───────────┐
         │     API Service       │
         │  (REST + WebSocket)   │
         └───────────┬───────────┘
                     │
         ┌───────────▼───────────┐
         │   Frontend Dashboard  │
         │      (Next.js)        │
         └───────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18.0.0
- Docker & Docker Compose
- npm or yarn

### 1. Clone and Setup

```bash
cd /data/BTCethIndexer

# Copy environment file
cp .env.example .env

# Install dependencies
npm install
```

### 2. Start Infrastructure

```bash
# Start PostgreSQL and Redis
npm run docker:up

# Wait for database to initialize (about 10 seconds)
```

### 3. Run Development Servers

```bash
# Terminal 1: Start Indexer
cd packages/indexer && npm run dev

# Terminal 2: Start API
cd packages/api && npm run dev

# Terminal 3: Start Frontend
cd packages/frontend && npm run dev
```

### 4. Access the Application

- **Dashboard**: http://localhost:3000
- **API**: http://localhost:3001/api
- **API Docs**: http://localhost:3001/docs

## 📦 Project Structure

```
BTCethIndexer/
├── packages/
│   ├── indexer/          # Blockchain indexing service
│   │   ├── src/
│   │   │   ├── ethereum/   # ETH block fetching
│   │   │   ├── bitcoin/    # BTC block fetching
│   │   │   ├── database/   # Entities & repositories
│   │   │   └── scheduler/  # Polling scheduler
│   │   └── package.json
│   │
│   ├── api/              # REST API + WebSocket
│   │   ├── src/
│   │   │   ├── blocks/     # Block endpoints
│   │   │   ├── transactions/
│   │   │   ├── wallet/     # Wallet endpoints
│   │   │   ├── search/     # AI search
│   │   │   ├── analytics/
│   │   │   └── websocket/  # Real-time updates
│   │   └── package.json
│   │
│   └── frontend/         # Next.js dashboard
│       ├── app/
│       │   ├── page.tsx        # Dashboard
│       │   ├── blocks/         # Block explorer
│       │   ├── transactions/   # TX explorer
│       │   ├── wallet/         # Wallet view
│       │   ├── search/         # AI search
│       │   └── analytics/      # Analytics
│       └── package.json
│
├── docker/
│   ├── docker-compose.yml
│   ├── init/               # DB schema
│   └── Dockerfile.*
│
├── .env
└── package.json            # Monorepo root
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ETH_RPC_URL` | Ethereum RPC endpoint | `https://ethereum-rpc.publicnode.com` |
| `BTC_RPC_URL` | Bitcoin RPC endpoint | `https://bitcoin-rpc.publicnode.com` |
| `DATABASE_URL` | PostgreSQL connection | `postgresql://postgres:postgres@localhost:5432/indexer` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379` |
| `INDEXER_POLL_INTERVAL` | Polling interval (ms) | `1000` |
| `OPENAI_API_KEY` | OpenAI API key (optional) | - |

## 📡 API Endpoints

### Blocks
- `GET /api/blocks` - Get latest blocks
- `GET /api/blocks/:chain/:number` - Get block by number
- `GET /api/blocks/hash/:hash` - Get block by hash

### Transactions
- `GET /api/transactions` - Get latest transactions
- `GET /api/transactions/:hash` - Get transaction by hash
- `GET /api/transactions/address/:address` - Get address transactions

### Wallet
- `GET /api/wallet/:address` - Get wallet info
- `GET /api/wallet/:address/transactions` - Get wallet transactions
- `GET /api/wallet/:address/summary` - Get AI summary

### Search
- `GET /api/search?q=...` - Basic search
- `POST /api/search/ai` - AI-powered search

### Analytics
- `GET /api/analytics/dashboard` - Dashboard data
- `GET /api/analytics/stats/:chain` - Network stats
- `GET /api/analytics/volume/:chain` - Transaction volume

## 🔌 WebSocket Events

Connect to `ws://localhost:3001/blockchain`

### Subscribe to chains:
```javascript
socket.emit('subscribe', { chains: ['ETH', 'BTC'] });
```

### Listen for events:
```javascript
socket.on('new_block', (block) => { ... });
socket.on('new_transaction', (tx) => { ... });
```

## 🐳 Docker Production

```bash
# Build and run all services
docker-compose -f docker/docker-compose.yml up -d

# View logs
docker-compose -f docker/docker-compose.yml logs -f
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run specific package tests
npm test --workspace=packages/api
```

## 📈 Future Improvements

- [ ] Add OpenAI-powered embeddings for semantic search
- [ ] Implement wallet clustering algorithms
- [ ] Add MEV detection for Ethereum
- [ ] Redis caching layer for frequently accessed data
- [ ] Prometheus metrics and Grafana dashboards
- [ ] Rate limiting and API authentication

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.
