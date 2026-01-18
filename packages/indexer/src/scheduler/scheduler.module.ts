import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { EthereumModule } from '../ethereum/ethereum.module';
import { BitcoinModule } from '../bitcoin/bitcoin.module';

@Module({
    imports: [EthereumModule, BitcoinModule],
    providers: [SchedulerService],
    exports: [SchedulerService],
})
export class SchedulerModule { }
