import { Module } from '@nestjs/common';
import { IeltsController } from './ielts.controller.js';
import { IeltsService } from './ielts.service.js';

@Module({ controllers: [IeltsController], providers: [IeltsService] })
export class IeltsModule {}
