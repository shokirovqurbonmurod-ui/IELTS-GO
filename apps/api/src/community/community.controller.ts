import { Body, Controller, Delete, Get, HttpCode, Ip, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { z } from 'zod';
import { PERMISSIONS, clubQuerySchema, clubSchema, examSubmitSchema, type ClubQuery, type ExamSubmitDto } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { ClubsService } from './clubs.service.js';
import { ExamsService } from './exams.service.js';

type ClubInput = z.output<typeof clubSchema>;

@ApiTags('community')
@ApiBearerAuth()
@Controller()
@RequirePermissions(PERMISSIONS.LEARN)
export class CommunityController {
  constructor(
    private readonly clubs: ClubsService,
    private readonly exams: ExamsService,
  ) {}

  @Get('clubs')
  @ApiOperation({ summary: 'Speaking clubs: upcoming, mine, hosting or past' })
  list(@CurrentUser() u: RequestUser, @Query(new ZodValidationPipe(clubQuerySchema)) q: ClubQuery) {
    return this.clubs.list(u.id, q);
  }

  @Post('clubs')
  @RequirePermissions(PERMISSIONS.CLUB_HOST)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  create(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(clubSchema)) dto: ClubInput, @Ip() ip: string) {
    return this.clubs.create(u, dto, ip);
  }

  @Put('clubs/:id')
  @RequirePermissions(PERMISSIONS.CLUB_HOST)
  update(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(clubSchema)) dto: ClubInput) {
    return this.clubs.update(u, id, dto);
  }

  @Delete('clubs/:id')
  @RequirePermissions(PERMISSIONS.CLUB_HOST)
  cancel(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Ip() ip: string) {
    return this.clubs.cancel(u, id, ip);
  }

  @Post('clubs/:id/join')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  join(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.clubs.join(u.id, id);
  }

  @Delete('clubs/:id/join')
  leave(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.clubs.leave(u.id, id);
  }

  @Get('exams')
  @ApiOperation({ summary: 'Test centre: practice tests with my results' })
  examList(@CurrentUser() u: RequestUser) {
    return this.exams.list(u.id);
  }

  @Post('exams/:slug/start')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  start(@CurrentUser() u: RequestUser, @Param('slug') slug: string) {
    return this.exams.start(u.id, slug.slice(0, 120));
  }

  @Post('exams/attempts/:id/submit')
  @HttpCode(200)
  submit(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(examSubmitSchema)) dto: ExamSubmitDto) {
    return this.exams.submit(u.id, id, dto);
  }
}
