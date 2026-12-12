import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module.js';
import { GamificationModule } from '../gamification/gamification.module.js';
import { LearningController } from './learning.controller.js';
import { LearningService } from './learning.service.js';
import { CourseBooksController } from './course-books.controller.js';
import { CourseBooksService } from './course-books.service.js';
import { PracticeController } from './practice.controller.js';
import { PracticeService } from './practice.service.js';

@Module({ imports: [GamificationModule, BillingModule], controllers: [LearningController, CourseBooksController, PracticeController], providers: [LearningService, CourseBooksService, PracticeService] })
export class LearningModule {}
