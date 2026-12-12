import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { PlacementModule } from './placement/placement.module.js';
import { LearningModule } from './learning/learning.module.js';
import { BooksModule } from './books/books.module.js';
import { GamificationModule } from './gamification/gamification.module.js';
import { AdminModule } from './admin/admin.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ClassesModule } from './classes/classes.module.js';
import { StudyModule } from './study/study.module.js';
import { CommunityModule } from './community/community.module.js';
import { AiModule } from './ai/ai.module.js';
import { IeltsModule } from './ielts/ielts.module.js';
import { NotebookModule } from './notebook/notebook.module.js';
import { ChatModule } from './chat/chat.module.js';
import { TelegramModule } from './telegram/telegram.module.js';
import { BillingModule } from './billing/billing.module.js';
import { HealthController } from './health/health.controller.js';

/**
 * Modular monolith root. Each business domain is a Nest module with its own
 * controller/service; modules talk through exported services, never through
 * each other's tables directly (keeps future extraction into services possible).
 */
@Module({
  imports: [
    ThrottlerModule.forRoot({ throttlers: [{ name: 'default', ttl: 60_000, limit: 120 }] }),
    PrismaModule,
    AuditModule,
    AuthModule,
    UsersModule,
    DashboardModule,
    PlacementModule,
    LearningModule,
    BooksModule,
    GamificationModule,
    BillingModule,
    AdminModule,
    NotificationsModule,
    ClassesModule,
    StudyModule,
    CommunityModule,
    AiModule,
    IeltsModule,
    NotebookModule,
    ChatModule,
    TelegramModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
