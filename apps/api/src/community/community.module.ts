import { Module } from '@nestjs/common';
import { CommunityController } from './community.controller.js';
import { ClubsService } from './clubs.service.js';
import { ExamsService } from './exams.service.js';

@Module({ controllers: [CommunityController], providers: [ClubsService, ExamsService] })
export class CommunityModule {}
