import { Global, Module } from '@nestjs/common';
import { ClassTelegramController, TelegramAdminController, TelegramController } from './telegram.controller.js';
import { TelegramService } from './telegram.service.js';

@Global()
@Module({ controllers: [TelegramController, ClassTelegramController, TelegramAdminController], providers: [TelegramService], exports: [TelegramService] })
export class TelegramModule {}
