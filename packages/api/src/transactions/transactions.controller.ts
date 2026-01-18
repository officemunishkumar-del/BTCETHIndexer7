import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
    constructor(private readonly transactionsService: TransactionsService) { }

    @Get()
    @ApiOperation({ summary: 'Get latest transactions' })
    @ApiQuery({ name: 'chain', required: false, enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async getLatest(
        @Query('chain') chain?: 'ETH' | 'BTC',
        @Query('limit') limit?: number,
    ) {
        return this.transactionsService.getLatest(chain, limit || 20);
    }

    @Get('stats/:chain')
    @ApiOperation({ summary: 'Get transaction statistics' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    async getStats(@Param('chain') chain: 'ETH' | 'BTC') {
        return this.transactionsService.getStats(chain);
    }

    @Get(':hash')
    @ApiOperation({ summary: 'Get transaction by hash' })
    @ApiParam({ name: 'hash', type: String })
    async getByHash(@Param('hash') hash: string) {
        const tx = await this.transactionsService.getByHash(hash);
        if (!tx) {
            return null;
        }

        // Include logs for ETH transactions
        if (tx.chain === 'ETH') {
            const logs = await this.transactionsService.getLogs(hash);
            return { ...tx, logs };
        }

        return tx;
    }

    @Get('block/:blockNumber')
    @ApiOperation({ summary: 'Get transactions in a block' })
    @ApiParam({ name: 'blockNumber', type: Number })
    @ApiQuery({ name: 'chain', required: false, enum: ['ETH', 'BTC'] })
    async getByBlock(
        @Param('blockNumber') blockNumber: number,
        @Query('chain') chain?: 'ETH' | 'BTC',
    ) {
        return this.transactionsService.getByBlock(blockNumber, chain);
    }

    @Get('address/:address')
    @ApiOperation({ summary: 'Get transactions for an address' })
    @ApiParam({ name: 'address', type: String })
    @ApiQuery({ name: 'chain', required: false, enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async getByAddress(
        @Param('address') address: string,
        @Query('chain') chain?: 'ETH' | 'BTC',
        @Query('limit') limit?: number,
    ) {
        return this.transactionsService.getByAddress(address, chain, limit || 50);
    }

    @Get(':hash/logs')
    @ApiOperation({ summary: 'Get logs for a transaction (ETH only)' })
    @ApiParam({ name: 'hash', type: String })
    async getLogs(@Param('hash') hash: string) {
        return this.transactionsService.getLogs(hash);
    }
}
