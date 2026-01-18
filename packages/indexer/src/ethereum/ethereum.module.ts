import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { EthereumIndexer } from './eth.indexer';
import { EthereumRpcService } from './eth-rpc.service';

@Module({
    imports: [HttpModule],
    providers: [EthereumIndexer, EthereumRpcService],
    exports: [EthereumIndexer, EthereumRpcService],
})
export class EthereumModule { }
