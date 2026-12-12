import { Module } from '@nestjs/common';
import { AdminPromoController, BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { ClickService } from './click.service.js';
import { PaymeService } from './payme.service.js';

@Module({ controllers: [BillingController, AdminPromoController], providers: [BillingService, PaymeService, ClickService], exports: [BillingService] })
export class BillingModule {}
