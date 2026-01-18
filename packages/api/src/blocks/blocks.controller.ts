import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { BlocksService } from './blocks.service';

@ApiTags('blocks')
@Controller('blocks')
export class BlocksController {
    constructor(private readonly blocksService: BlocksService) { }

    @Get()
    @ApiOperation({ summary: 'Get latest blocks' })
    @ApiQuery({ name: 'chain', required: false, enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async getLatest(
        @Query('chain') chain?: 'ETH' | 'BTC',
        @Query('limit') limit?: number,
    ) {
        return this.blocksService.getLatest(chain, limit || 20);
    }

    @Get('stats/:chain')
    @ApiOperation({ summary: 'Get block statistics for a chain' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    async getStats(@Param('chain') chain: 'ETH' | 'BTC') {
        return this.blocksService.getStats(chain);
    }

    @Get(':chain/latest')
    @ApiOperation({ summary: 'Get latest blocks for a chain' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async getLatestByChain(
        @Param('chain') chain: 'ETH' | 'BTC',
        @Query('limit') limit?: number,
    ) {
        return this.blocksService.getLatest(chain, limit || 20);
    }

    @Get(':chain/:number')
    @ApiOperation({ summary: 'Get block by number' })
    @ApiParam({ name: 'chain', enum: ['ETH', 'BTC'] })
    @ApiParam({ name: 'number', type: Number })
    async getByNumber(
        @Param('chain') chain: 'ETH' | 'BTC',
        @Param('number') blockNumber: number,
    ) {
        return this.blocksService.getByNumber(chain, blockNumber);
    }

    @Get('hash/:hash')
    @ApiOperation({ summary: 'Get block by hash' })
    @ApiParam({ name: 'hash', type: String })
    async getByHash(@Param('hash') hash: string) {
        return this.blocksService.getByHash(hash);
    }
}
