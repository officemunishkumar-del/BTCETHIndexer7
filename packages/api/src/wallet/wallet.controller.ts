import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { WalletService } from './wallet.service';

@ApiTags('wallet')
@Controller('wallet')
export class WalletController {
    constructor(private readonly walletService: WalletService) { }

    @Get('search')
    @ApiOperation({ summary: 'Search for wallets' })
    @ApiQuery({ name: 'q', required: true, type: String })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async search(
        @Query('q') query: string,
        @Query('limit') limit?: number,
    ) {
        return this.walletService.search(query, limit || 20);
    }

    @Get('top/:chain')
    @ApiOperation({ summary: 'Get top addresses by transaction count' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async getTopAddresses(
        @Param('chain') chain: 'ETH' | 'BTC',
        @Query('limit') limit?: number,
    ) {
        return this.walletService.getTopAddresses(chain, limit || 10);
    }

    @Get(':address')
    @ApiOperation({ summary: 'Get wallet info by address' })
    @ApiParam({ name: 'address', type: String })
    @ApiQuery({ name: 'chain', required: false, enum: ['ETH', 'BTC'] })
    async getWalletInfo(
        @Param('address') address: string,
        @Query('chain') chain?: 'ETH' | 'BTC',
    ) {
        return this.walletService.getWalletInfo(address, chain);
    }

    @Get(':address/transactions')
    @ApiOperation({ summary: 'Get wallet transactions' })
    @ApiParam({ name: 'address', type: String })
    @ApiQuery({ name: 'chain', required: false, enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'offset', required: false, type: Number })
    async getTransactions(
        @Param('address') address: string,
        @Query('chain') chain?: 'ETH' | 'BTC',
        @Query('limit') limit?: number,
        @Query('offset') offset?: number,
    ) {
        return this.walletService.getTransactions(address, chain, limit || 50, offset || 0);
    }

    @Get(':address/summary')
    @ApiOperation({ summary: 'Get AI-generated wallet summary' })
    @ApiParam({ name: 'address', type: String })
    @ApiQuery({ name: 'chain', required: false, enum: ['ETH', 'BTC'] })
    async getSummary(
        @Param('address') address: string,
        @Query('chain') chain?: 'ETH' | 'BTC',
    ) {
        return this.walletService.getSummary(address, chain);
    }
}
