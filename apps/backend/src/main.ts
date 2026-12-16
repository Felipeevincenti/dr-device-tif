import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadEnvironment } from './infrastructure/config/environment';

async function bootstrap(): Promise<void> {
  const environment = loadEnvironment(process.env);
  const app = await NestFactory.create(AppModule);
  await app.listen(environment.port, '0.0.0.0');
}

void bootstrap();
