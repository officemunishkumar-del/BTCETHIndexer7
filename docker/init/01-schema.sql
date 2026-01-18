-- Enable pgvector extension for AI embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- =====================================================
-- BLOCKS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS blocks (
    id SERIAL PRIMARY KEY,
    chain VARCHAR(10) NOT NULL CHECK (chain IN ('ETH', 'BTC')),
    block_number BIGINT NOT NULL,
    block_hash VARCHAR(66) NOT NULL,
    parent_hash VARCHAR(66),
    timestamp TIMESTAMP NOT NULL,
    miner VARCHAR(66),
    difficulty VARCHAR(78),
    total_difficulty VARCHAR(78),
    nonce VARCHAR(20),
    gas_used BIGINT,
    gas_limit BIGINT,
    base_fee_per_gas VARCHAR(78),
    tx_count INTEGER DEFAULT 0,
    size INTEGER,
    weight INTEGER,
    version INTEGER,
    merkle_root VARCHAR(66),
    raw_data JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_chain_block UNIQUE (chain, block_number),
    CONSTRAINT unique_block_hash UNIQUE (block_hash)
);

-- Indexes for blocks
CREATE INDEX idx_blocks_chain_number ON blocks(chain, block_number DESC);
CREATE INDEX idx_blocks_timestamp ON blocks(timestamp DESC);
CREATE INDEX idx_blocks_hash ON blocks(block_hash);

-- =====================================================
-- TRANSACTIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    chain VARCHAR(10) NOT NULL CHECK (chain IN ('ETH', 'BTC')),
    tx_hash VARCHAR(66) NOT NULL,
    block_hash VARCHAR(66),
    block_number BIGINT,
    tx_index INTEGER,
    from_address VARCHAR(66),
    to_address VARCHAR(66),
    value VARCHAR(78),
    gas_price VARCHAR(78),
    max_fee_per_gas VARCHAR(78),
    max_priority_fee_per_gas VARCHAR(78),
    gas_limit BIGINT,
    gas_used BIGINT,
    nonce BIGINT,
    input_data TEXT,
    status INTEGER,
    contract_address VARCHAR(66),
    timestamp TIMESTAMP,
    fee VARCHAR(78),
    confirmations INTEGER DEFAULT 0,
    is_coinbase BOOLEAN DEFAULT FALSE,
    raw_data JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_tx_hash UNIQUE (tx_hash)
);

-- Indexes for transactions
CREATE INDEX idx_tx_block ON transactions(block_number DESC);
CREATE INDEX idx_tx_from ON transactions(from_address);
CREATE INDEX idx_tx_to ON transactions(to_address);
CREATE INDEX idx_tx_timestamp ON transactions(timestamp DESC);
CREATE INDEX idx_tx_chain ON transactions(chain);

-- =====================================================
-- LOGS TABLE (ETH only)
-- =====================================================
CREATE TABLE IF NOT EXISTS logs (
    id SERIAL PRIMARY KEY,
    tx_hash VARCHAR(66) NOT NULL,
    log_index INTEGER NOT NULL,
    block_number BIGINT,
    block_hash VARCHAR(66),
    address VARCHAR(66) NOT NULL,
    topic0 VARCHAR(66),
    topic1 VARCHAR(66),
    topic2 VARCHAR(66),
    topic3 VARCHAR(66),
    data TEXT,
    removed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_log UNIQUE (tx_hash, log_index)
);

-- Indexes for logs
CREATE INDEX idx_logs_address ON logs(address);
CREATE INDEX idx_logs_topic0 ON logs(topic0);
CREATE INDEX idx_logs_block ON logs(block_number DESC);
CREATE INDEX idx_logs_tx ON logs(tx_hash);

-- =====================================================
-- ADDRESSES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS addresses (
    id SERIAL PRIMARY KEY,
    chain VARCHAR(10) NOT NULL CHECK (chain IN ('ETH', 'BTC')),
    address VARCHAR(66) NOT NULL,
    address_type VARCHAR(20),
    first_seen TIMESTAMP,
    last_seen TIMESTAMP,
    tx_count INTEGER DEFAULT 0,
    received_count INTEGER DEFAULT 0,
    sent_count INTEGER DEFAULT 0,
    total_received VARCHAR(78) DEFAULT '0',
    total_sent VARCHAR(78) DEFAULT '0',
    balance VARCHAR(78) DEFAULT '0',
    labels TEXT[],
    tags TEXT[],
    risk_score FLOAT,
    is_contract BOOLEAN DEFAULT FALSE,
    contract_creator VARCHAR(66),
    embedding VECTOR(1536),
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_chain_address UNIQUE (chain, address)
);

-- Indexes for addresses
CREATE INDEX idx_addr_chain ON addresses(chain);
CREATE INDEX idx_addr_address ON addresses(address);
CREATE INDEX idx_addr_balance ON addresses(balance);
CREATE INDEX idx_addr_risk ON addresses(risk_score);
CREATE INDEX idx_addr_labels ON addresses USING GIN(labels);

-- =====================================================
-- INDEXER STATE TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS indexer_state (
    id SERIAL PRIMARY KEY,
    chain VARCHAR(10) NOT NULL UNIQUE CHECK (chain IN ('ETH', 'BTC')),
    last_indexed_block BIGINT NOT NULL DEFAULT 0,
    last_indexed_hash VARCHAR(66),
    last_indexed_at TIMESTAMP,
    status VARCHAR(20) DEFAULT 'idle',
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Initialize indexer state
INSERT INTO indexer_state (chain, last_indexed_block, status) 
VALUES ('ETH', 0, 'idle'), ('BTC', 0, 'idle')
ON CONFLICT (chain) DO NOTHING;

-- =====================================================
-- AI EMBEDDINGS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS embeddings (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(20) NOT NULL,
    entity_id VARCHAR(66) NOT NULL,
    chain VARCHAR(10) NOT NULL,
    embedding VECTOR(1536),
    content TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT unique_embedding UNIQUE (entity_type, entity_id, chain)
);

-- Index for vector similarity search
CREATE INDEX idx_embeddings_vector ON embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- =====================================================
-- ANALYTICS CACHE TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS analytics_cache (
    id SERIAL PRIMARY KEY,
    cache_key VARCHAR(255) NOT NULL UNIQUE,
    cache_value JSONB NOT NULL,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_analytics_expiry ON analytics_cache(expires_at);

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers
CREATE TRIGGER update_blocks_updated_at BEFORE UPDATE ON blocks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_addresses_updated_at BEFORE UPDATE ON addresses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_indexer_state_updated_at BEFORE UPDATE ON indexer_state
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- VIEWS
-- =====================================================

-- Latest blocks view
CREATE OR REPLACE VIEW latest_blocks AS
SELECT * FROM blocks ORDER BY timestamp DESC LIMIT 100;

-- Latest transactions view
CREATE OR REPLACE VIEW latest_transactions AS
SELECT * FROM transactions ORDER BY timestamp DESC LIMIT 100;

-- Network stats view
CREATE OR REPLACE VIEW network_stats AS
SELECT 
    chain,
    COUNT(*) as total_blocks,
    MAX(block_number) as latest_block,
    SUM(tx_count) as total_transactions,
    MAX(timestamp) as last_block_time
FROM blocks
GROUP BY chain;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
