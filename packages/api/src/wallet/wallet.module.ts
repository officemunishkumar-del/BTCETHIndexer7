import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { Address } from '../entities/address.entity';
import { Transaction } from '../entities/transaction.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Address, Transaction])],
    controllers: [WalletController],
    providers: [WalletService],
    exports: [WalletService],
})
export class WalletModule { }
