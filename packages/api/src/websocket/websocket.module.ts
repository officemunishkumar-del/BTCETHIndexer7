import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlockchainGateway } from './blockchain.gateway';
import { Block } from '../entities/block.entity';
import { Transaction } from '../entities/transaction.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Block, Transaction])],
    providers: [BlockchainGateway],
    exports: [BlockchainGateway],
})
export class WebsocketModule { }
