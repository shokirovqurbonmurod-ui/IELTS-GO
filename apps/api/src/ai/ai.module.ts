import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module.js';
import { AiClient } from './ai-client.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { SpeakingService } from '../speaking/speaking.service.js';

@Module({ imports: [BillingModule], controllers: [AiController], providers: [AiClient, AiService, SpeakingService] })
export class AiModule {}
