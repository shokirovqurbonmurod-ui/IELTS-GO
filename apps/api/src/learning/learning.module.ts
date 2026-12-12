import { Module } from '@nestjs/common';
import { GamificationModule } from '../gamification/gamification.module.js';
import { LearningController } from './learning.controller.js';
import { LearningService } from './learning.service.js';

@Module({ imports: [GamificationModule], controllers: [LearningController], providers: [LearningService] })
export class LearningModule {}
