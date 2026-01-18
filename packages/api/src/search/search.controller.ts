import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBody } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';
import { SearchService } from './search.service';

class AISearchDto {
    @IsString()
    @IsNotEmpty()
    query: string;
}

@ApiTags('search')
@Controller('search')
export class SearchController {
    constructor(private readonly searchService: SearchService) { }

    @Get()
    @ApiOperation({ summary: 'Search for blocks, transactions, or addresses' })
    @ApiQuery({ name: 'q', required: true, type: String })
    async search(@Query('q') query: string) {
        return this.searchService.search(query);
    }

    @Post('ai')
    @ApiOperation({ summary: 'AI-powered natural language search' })
    @ApiBody({ type: AISearchDto })
    async aiSearch(@Body() body: AISearchDto) {
        return this.searchService.aiSearch(body.query);
    }
}
