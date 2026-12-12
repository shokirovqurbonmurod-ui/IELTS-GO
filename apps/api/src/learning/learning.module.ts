import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module.js';
import { GamificationModule } from '../gamification/gamification.module.js';
import { LearningController } from './learning.controller.js';
import { LearningService } from './learning.service.js';

@Module({ imports: [GamificationModule, BillingModule], controllers: [LearningController], providers: [LearningService] })
export class LearningModule {}
