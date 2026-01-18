import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // Enable CORS
    app.enableCors({
        origin: process.env.CORS_ORIGIN || '*',
        credentials: true,
    });

    // Global validation pipe
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            transform: true,
            forbidNonWhitelisted: true,
        }),
    );

    // Swagger documentation
    const config = new DocumentBuilder()
        .setTitle('Blockchain Indexer API')
        .setDescription('API for BTC & ETH blockchain data with AI analytics')
        .setVersion('1.0')
        .addTag('blocks', 'Block data endpoints')
        .addTag('transactions', 'Transaction endpoints')
        .addTag('wallet', 'Wallet/Address endpoints')
        .addTag('analytics', 'Analytics and AI endpoints')
        .addTag('search', 'AI-powered search')
        .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);

    const port = process.env.API_PORT || 3001;
    await app.listen(port);

    console.log(`🚀 API running on http://localhost:${port}`);
    console.log(`📚 Swagger docs at http://localhost:${port}/docs`);
}

bootstrap();
