import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
    const logger = new Logger('IndexerBootstrap');

    const app = await NestFactory.create(AppModule, {
        logger: ['error', 'warn', 'log', 'debug', 'verbose'],
    });

    // Graceful shutdown
    const signals = ['SIGTERM', 'SIGINT'];
    signals.forEach((signal) => {
        process.on(signal, async () => {
            logger.log(`Received ${signal}, shutting down gracefully...`);
            await app.close();
            process.exit(0);
        });
    });

    logger.log('🚀 Blockchain Indexer Service Started');
    logger.log(`📊 ETH RPC: ${process.env.ETH_RPC_URL}`);
    logger.log(`₿ BTC RPC: ${process.env.BTC_RPC_URL}`);
    logger.log(`🔄 Poll Interval: ${process.env.INDEXER_POLL_INTERVAL || 1000}ms`);

    await app.init();
}

bootstrap();
