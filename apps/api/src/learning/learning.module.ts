import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module.js';
import { GamificationModule } from '../gamification/gamification.module.js';
import { LearningController } from './learning.controller.js';
import { LearningService } from './learning.service.js';
import { CourseBooksController } from './course-books.controller.js';
import { CourseBooksService } from './course-books.service.js';

@Module({ imports: [GamificationModule, BillingModule], controllers: [LearningController, CourseBooksController], providers: [LearningService, CourseBooksService] })
export class LearningModule {}
