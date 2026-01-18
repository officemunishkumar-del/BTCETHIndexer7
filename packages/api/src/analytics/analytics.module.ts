import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { Block } from '../entities/block.entity';
import { Transaction } from '../entities/transaction.entity';
import { Address } from '../entities/address.entity';
import { IndexerState } from '../entities/indexer-state.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Block, Transaction, Address, IndexerState])],
    controllers: [AnalyticsController],
    providers: [AnalyticsService],
    exports: [AnalyticsService],
})
export class AnalyticsModule { }
