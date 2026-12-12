import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { env } from './config/env.js';

/** Shared app configuration, used by main.ts and by e2e tests (so tests hit the real setup). */
export function configureApp(app: INestApplication) {
  const cfg = env();
  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  // Book page uploads arrive as raw image bodies (admin only; size re-checked in BooksService).
  (app as NestExpressApplication).useBodyParser('raw', { type: ['image/webp', 'image/jpeg', 'image/png'], limit: '5mb' });
  app.enableCors({
    origin: cfg.CORS_ORIGINS.split(',').map((o) => o.trim()),
    credentials: false, // web uses a server-side BFF; mobile uses bearer tokens
  });
  app.enableShutdownHooks();

  if (cfg.NODE_ENV !== 'production') {
    const doc = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('IELTS GO API')
        .setDescription('REST API for web, mobile, teacher and admin clients')
        .setVersion('0.1.0')
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup('api/docs', app, doc, { jsonDocumentUrl: 'api/docs/openapi.json' });
  }
}
