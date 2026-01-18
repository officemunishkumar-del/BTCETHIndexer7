import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { EthereumModule } from './ethereum/ethereum.module';
import { BitcoinModule } from './bitcoin/bitcoin.module';
import { DatabaseModule } from './database/database.module';
import { SchedulerModule } from './scheduler/scheduler.module';

@Module({
    imports: [
        // Configuration
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: ['.env', '../../.env'],
        }),

        // Scheduling for periodic tasks
        ScheduleModule.forRoot(),

        // Database connection
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                type: 'postgres',
                url: configService.get<string>('DATABASE_URL'),
                autoLoadEntities: true,
                synchronize: false, // Using migrations
                logging: configService.get<string>('LOG_LEVEL') === 'debug',
            }),
        }),

        // Feature modules
        DatabaseModule,
        EthereumModule,
        BitcoinModule,
        SchedulerModule,
    ],
})
export class AppModule { }
