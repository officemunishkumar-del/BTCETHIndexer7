import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { Block } from '../entities/block.entity';
import { Transaction } from '../entities/transaction.entity';
import { Address } from '../entities/address.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Block, Transaction, Address])],
    controllers: [SearchController],
    providers: [SearchService],
    exports: [SearchService],
})
export class SearchModule { }
