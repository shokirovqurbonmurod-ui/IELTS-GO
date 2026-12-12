import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module.js';
import { AiClient } from './ai-client.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { SpeakingService } from '../speaking/speaking.service.js';
import { WritingController, WritingReviewController } from '../writing/writing.controller.js';
import { WritingService } from '../writing/writing.service.js';

@Module({ imports: [BillingModule], controllers: [AiController, WritingController, WritingReviewController], providers: [AiClient, AiService, SpeakingService, WritingService] })
export class AiModule {}
