import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface EthBlock {
    number: string;
    hash: string;
    parentHash: string;
    timestamp: string;
    miner: string;
    difficulty: string;
    totalDifficulty: string;
    nonce: string;
    gasUsed: string;
    gasLimit: string;
    baseFeePerGas?: string;
    size: string;
    transactions: EthTransaction[] | string[];
}

export interface EthTransaction {
    hash: string;
    blockHash: string;
    blockNumber: string;
    transactionIndex: string;
    from: string;
    to: string | null;
    value: string;
    gasPrice: string;
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
    gas: string;
    nonce: string;
    input: string;
}

export interface EthTransactionReceipt {
    transactionHash: string;
    transactionIndex: string;
    blockHash: string;
    blockNumber: string;
    from: string;
    to: string | null;
    gasUsed: string;
    status: string;
    contractAddress: string | null;
    logs: EthLog[];
}

export interface EthLog {
    transactionHash: string;
    logIndex: string;
    blockNumber: string;
    blockHash: string;
    address: string;
    topics: string[];
    data: string;
    removed: boolean;
}

@Injectable()
export class EthereumRpcService {
    private readonly logger = new Logger(EthereumRpcService.name);
    private readonly client: AxiosInstance;
    private requestId = 0;

    constructor(private configService: ConfigService) {
        const rpcUrl = this.configService.get<string>('ETH_RPC_URL', 'https://ethereum-rpc.publicnode.com');
        this.client = axios.create({
            baseURL: rpcUrl,
            headers: { 'Content-Type': 'application/json' },
            timeout: 30000,
        });
        this.logger.log(`Ethereum RPC configured: ${rpcUrl}`);
    }

    private async rpcCall<T>(method: string, params: any[] = []): Promise<T> {
        const id = ++this.requestId;
        try {
            const response = await this.client.post('', {
                jsonrpc: '2.0',
                method,
                params,
                id,
            });

            if (response.data.error) {
                throw new Error(`RPC Error: ${response.data.error.message}`);
            }

            return response.data.result;
        } catch (error) {
            this.logger.error(`RPC call failed: ${method}`, error.message);
            throw error;
        }
    }

    async getBlockNumber(): Promise<number> {
        const result = await this.rpcCall<string>('eth_blockNumber');
        return parseInt(result, 16);
    }

    async getBlockByNumber(blockNumber: number, includeTxs: boolean = true): Promise<EthBlock | null> {
        // Ensure blockNumber is a proper number (database BigInt may come as string)
        const blockNum = Number(blockNumber);
        // Format as hex without leading zeros (e.g., 0x1 not 0x01)
        const hexNumber = '0x' + blockNum.toString(16);
        this.logger.debug(`Fetching block ${blockNum} with hex ${hexNumber}`);
        return this.rpcCall<EthBlock | null>('eth_getBlockByNumber', [hexNumber, includeTxs]);
    }

    async getBlockByHash(blockHash: string, includeTxs: boolean = true): Promise<EthBlock | null> {
        return this.rpcCall<EthBlock | null>('eth_getBlockByHash', [blockHash, includeTxs]);
    }

    async getTransactionReceipt(txHash: string): Promise<EthTransactionReceipt | null> {
        return this.rpcCall<EthTransactionReceipt | null>('eth_getTransactionReceipt', [txHash]);
    }

    async getTransactionReceiptsBatch(txHashes: string[]): Promise<(EthTransactionReceipt | null)[]> {
        const batch = txHashes.map((hash, index) => ({
            jsonrpc: '2.0',
            method: 'eth_getTransactionReceipt',
            params: [hash],
            id: ++this.requestId,
        }));

        try {
            const response = await this.client.post('', batch);
            return response.data.map((r: any) => r.result);
        } catch (error) {
            this.logger.error('Batch receipt fetch failed', error.message);
            // Fallback to individual requests
            return Promise.all(txHashes.map(hash => this.getTransactionReceipt(hash)));
        }
    }

    async getBalance(address: string): Promise<string> {
        return this.rpcCall<string>('eth_getBalance', [address, 'latest']);
    }

    async getCode(address: string): Promise<string> {
        return this.rpcCall<string>('eth_getCode', [address, 'latest']);
    }

    async isContract(address: string): Promise<boolean> {
        const code = await this.getCode(address);
        return code !== '0x' && code !== '0x0';
    }
}
