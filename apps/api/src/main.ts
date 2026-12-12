import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './bootstrap.js';
import { env } from './config/env.js';

async function bootstrap() {
  const cfg = env(); // validate env before anything else
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  await app.listen(cfg.API_PORT, '0.0.0.0');
  Logger.log(`API ready on http://localhost:${cfg.API_PORT}/api/v1  ·  docs: /api/docs`, 'Bootstrap');
}
void bootstrap();
