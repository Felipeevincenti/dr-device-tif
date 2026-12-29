import 'dotenv/config';
import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import express, { type Express } from 'express';
import { AppModule } from './app.module';
import { loadAuthEnvironment, loadEnvironment } from './infrastructure/config/environment';
import { AUTH_INSTANCE, AUTH_MODULES } from './infrastructure/services/auth.factory';
import { GlobalExceptionFilter } from './presentation/http/filters/global-exception.filter';
import type {
  BetterAuthInstance,
  BetterAuthModules,
} from './infrastructure/services/better-auth-loader.service';

export function configureHttpApp(
  app: INestApplication,
  auth: BetterAuthInstance,
  modules: BetterAuthModules,
  frontendUrl: string,
): void {
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: frontendUrl,
    credentials: true,
  });
  app.useGlobalFilters(new GlobalExceptionFilter());

  const expressApp = app.getHttpAdapter().getInstance() as Express;
  const authHandler = modules.toNodeHandler(auth);
  expressApp.all('/api/auth/{*splat}', (req, res) => {
    void authHandler(req, res);
  });
  expressApp.use(express.json({ strict: false }));
  expressApp.use(express.urlencoded({ extended: true }));
}

async function bootstrap(): Promise<void> {
  const environment = loadEnvironment(process.env);
  const authEnvironment = loadAuthEnvironment(process.env);
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const auth = app.get<BetterAuthInstance>(AUTH_INSTANCE);
  const modules = app.get<BetterAuthModules>(AUTH_MODULES);

  configureHttpApp(app, auth, modules, authEnvironment.frontendUrl);
  await app.listen(environment.port, '0.0.0.0');
}

if (require.main === module) {
  void bootstrap();
}
