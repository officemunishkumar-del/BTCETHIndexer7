import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
    constructor(private readonly analyticsService: AnalyticsService) { }

    @Get('dashboard')
    @ApiOperation({ summary: 'Get dashboard data with all stats' })
    async getDashboard() {
        return this.analyticsService.getDashboardData();
    }

    @Get('stats/:chain')
    @ApiOperation({ summary: 'Get network statistics' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    async getNetworkStats(@Param('chain') chain: 'ETH' | 'BTC') {
        return this.analyticsService.getNetworkStats(chain);
    }

    @Get('volume/:chain')
    @ApiOperation({ summary: 'Get transaction volume over time' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'interval', required: false, enum: ['hour', 'day'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async getTransactionVolume(
        @Param('chain') chain: 'ETH' | 'BTC',
        @Query('interval') interval?: 'hour' | 'day',
        @Query('limit') limit?: number,
    ) {
        return this.analyticsService.getTransactionVolume(chain, interval || 'hour', limit || 24);
    }

    @Get('blocks/:chain')
    @ApiOperation({ summary: 'Get block production stats' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async getBlockStats(
        @Param('chain') chain: 'ETH' | 'BTC',
        @Query('limit') limit?: number,
    ) {
        return this.analyticsService.getBlockStats(chain, limit || 24);
    }

    @Get('active-addresses/:chain')
    @ApiOperation({ summary: 'Get active addresses count' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'hours', required: false, type: Number })
    async getActiveAddresses(
        @Param('chain') chain: 'ETH' | 'BTC',
        @Query('hours') hours?: number,
    ) {
        const count = await this.analyticsService.getActiveAddresses(chain, hours || 24);
        return { chain, activeAddresses: count, period: `${hours || 24}h` };
    }

    @Get('indexer-status')
    @ApiOperation({ summary: 'Get indexer status for all chains' })
    async getIndexerStatus() {
        return this.analyticsService.getIndexerStatus();
    }
}
