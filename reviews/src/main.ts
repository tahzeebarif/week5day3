import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Allow React frontend on port 3000 to connect
  app.enableCors({
    origin: ['http://localhost:3000'],
    credentials: true,
  });

  // Auto-validate incoming request bodies using class-validator decorators
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const port = process.env.PORT || 4000;
  await app.listen(port);
  console.log(`NestJS Reviews Service running on http://localhost:${port}`);
}

bootstrap();
