import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Block, Transaction, Log, Address, IndexerState } from './entities';
import { BlockRepository } from './repositories/block.repository';
import { TransactionRepository } from './repositories/transaction.repository';
import { LogRepository } from './repositories/log.repository';
import { AddressRepository } from './repositories/address.repository';
import { IndexerStateRepository } from './repositories/indexer-state.repository';

@Global()
@Module({
    imports: [
        TypeOrmModule.forFeature([Block, Transaction, Log, Address, IndexerState]),
    ],
    providers: [
        BlockRepository,
        TransactionRepository,
        LogRepository,
        AddressRepository,
        IndexerStateRepository,
    ],
    exports: [
        TypeOrmModule,
        BlockRepository,
        TransactionRepository,
        LogRepository,
        AddressRepository,
        IndexerStateRepository,
    ],
})
export class DatabaseModule { }
