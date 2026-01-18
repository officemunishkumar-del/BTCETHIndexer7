import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface BtcBlock {
    id: string; // block hash
    height: number;
    version: number;
    timestamp: number;
    tx_count: number;
    size: number;
    weight: number;
    merkle_root: string;
    previousblockhash: string;
    nonce: number;
    bits: number;
    difficulty: number;
}

export interface BtcTransaction {
    txid: string;
    version: number;
    locktime: number;
    vin: BtcVin[];
    vout: BtcVout[];
    size: number;
    weight: number;
    fee: number;
    status: {
        confirmed: boolean;
        block_height: number;
        block_hash: string;
        block_time: number;
    };
}

export interface BtcVin {
    txid: string;
    vout: number;
    prevout?: {
        scriptpubkey: string;
        scriptpubkey_address?: string;
        scriptpubkey_type: string;
        value: number;
    };
    scriptsig: string;
    sequence: number;
    is_coinbase: boolean;
}

export interface BtcVout {
    scriptpubkey: string;
    scriptpubkey_address?: string;
    scriptpubkey_type: string;
    value: number;
}

@Injectable()
export class BitcoinRpcService {
    private readonly logger = new Logger(BitcoinRpcService.name);
    private readonly client: AxiosInstance;

    constructor(private configService: ConfigService) {
        // Use Blockstream Esplora API (REST, not JSON-RPC)
        const rpcUrl = this.configService.get<string>('BTC_RPC_URL', 'https://blockstream.info/api');
        this.client = axios.create({
            baseURL: rpcUrl,
            timeout: 30000,
        });
        this.logger.log(`Bitcoin RPC configured: ${rpcUrl}`);
    }

    async getTipHeight(): Promise<number> {
        try {
            const response = await this.client.get('/blocks/tip/height');
            return parseInt(response.data, 10);
        } catch (error) {
            this.logger.error('Failed to get BTC tip height', error.message);
            throw error;
        }
    }

    async getBlockHash(height: number): Promise<string> {
        try {
            const response = await this.client.get(`/block-height/${height}`);
            return response.data;
        } catch (error) {
            this.logger.error(`Failed to get block hash for height ${height}`, error.message);
            throw error;
        }
    }

    async getBlock(hash: string): Promise<BtcBlock> {
        try {
            const response = await this.client.get(`/block/${hash}`);
            return response.data;
        } catch (error) {
            this.logger.error(`Failed to get block ${hash}`, error.message);
            throw error;
        }
    }

    async getBlockTransactions(hash: string, startIndex: number = 0): Promise<BtcTransaction[]> {
        try {
            const response = await this.client.get(`/block/${hash}/txs/${startIndex}`);
            return response.data;
        } catch (error) {
            this.logger.error(`Failed to get block txs for ${hash}`, error.message);
            throw error;
        }
    }

    async getTransaction(txid: string): Promise<BtcTransaction> {
        try {
            const response = await this.client.get(`/tx/${txid}`);
            return response.data;
        } catch (error) {
            this.logger.error(`Failed to get transaction ${txid}`, error.message);
            throw error;
        }
    }

    async getAddressInfo(address: string): Promise<any> {
        try {
            const response = await this.client.get(`/address/${address}`);
            return response.data;
        } catch (error) {
            this.logger.error(`Failed to get address info ${address}`, error.message);
            throw error;
        }
    }

    async getAddressTransactions(address: string): Promise<BtcTransaction[]> {
        try {
            const response = await this.client.get(`/address/${address}/txs`);
            return response.data;
        } catch (error) {
            this.logger.error(`Failed to get address txs ${address}`, error.message);
            throw error;
        }
    }

    async getAddressUtxos(address: string): Promise<any[]> {
        try {
            const response = await this.client.get(`/address/${address}/utxo`);
            return response.data;
        } catch (error) {
            this.logger.error(`Failed to get address UTXOs ${address}`, error.message);
            throw error;
        }
    }
}
