import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createPrismaClient, PrismaClient } from '@ea/database';
import { env } from '../config/env.js';

/**
 * Prisma client as an injectable service. We compose instead of extending PrismaClient
 * because Prisma 7 clients are created through a driver adapter factory.
 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client: PrismaClient = createPrismaClient(env().DATABASE_URL);

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
