import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { BitcoinIndexer } from './btc.indexer';
import { BitcoinRpcService } from './btc-rpc.service';

@Module({
    imports: [HttpModule],
    providers: [BitcoinIndexer, BitcoinRpcService],
    exports: [BitcoinIndexer, BitcoinRpcService],
})
export class BitcoinModule { }
