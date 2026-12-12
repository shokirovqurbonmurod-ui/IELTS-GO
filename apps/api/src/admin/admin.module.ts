import { Module } from '@nestjs/common';
import { BillingModule } from '../billing/billing.module.js';
import { AdminOpsController } from './admin-ops.controller.js';
import { AdminOpsService } from './admin-ops.service.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { ExecutiveService } from './executive.service.js';

@Module({ imports: [BillingModule], controllers: [AdminController, AdminOpsController], providers: [AdminService, AdminOpsService, ExecutiveService] })
export class AdminModule {}
