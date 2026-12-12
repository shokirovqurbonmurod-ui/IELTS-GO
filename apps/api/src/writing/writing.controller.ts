import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS, REVIEW_STATUSES, feedbackReviewSchema, writingDraftSchema, writingQuerySchema, writingSubmitSchema, type ReviewStatus, type WritingQuery } from '@ea/shared';
import type { z } from 'zod';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { WritingService } from './writing.service.js';

const UUID = /^[0-9a-f-]{36}$/i;

@ApiTags('writing')
@ApiBearerAuth()
@Controller('writing')
@RequirePermissions(PERMISSIONS.LEARN)
export class WritingController {
  constructor(private readonly writing: WritingService) {}

  @Get('tasks')
  tasks(@CurrentUser() u: RequestUser, @Query(new ZodValidationPipe(writingQuerySchema)) q: WritingQuery) {
    return this.writing.tasks(u.id, q);
  }

  @Get('tasks/:id')
  task(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.writing.task(u.id, id);
  }

  @Put('tasks/:id/draft')
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  draft(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(writingDraftSchema)) dto: z.output<typeof writingDraftSchema>) {
    return this.writing.saveDraft(u.id, id, dto.text);
  }

  @Post('tasks/:id/submissions')
  @HttpCode(200)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit a text; AI feedback (estimate) when available' })
  submit(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(writingSubmitSchema)) dto: z.output<typeof writingSubmitSchema>) {
    return this.writing.submit(u.id, id, dto);
  }

  @Get('submissions')
  history(@CurrentUser() u: RequestUser, @Query('task') task?: string) {
    return this.writing.history(u.id, task && UUID.test(task) ? task : undefined);
  }

  @Get('submissions/:id')
  submission(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.writing.submission(u.id, id);
  }
}

@ApiTags('writing')
@ApiBearerAuth()
@Controller('mentor/reviews')
@RequirePermissions(PERMISSIONS.FEEDBACK_REVIEW)
export class WritingReviewController {
  constructor(private readonly writing: WritingService) {}

  @Get()
  queue(@CurrentUser() u: RequestUser, @Query('status') status?: string) {
    const s = status === 'ALL' || (REVIEW_STATUSES as readonly string[]).includes(status ?? '') ? (status as ReviewStatus | 'ALL') : 'PENDING';
    return this.writing.queue(u, s);
  }

  @Get(':id')
  detail(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.writing.reviewDetail(u, id);
  }

  @Post(':id')
  @HttpCode(200)
  review(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(feedbackReviewSchema)) dto: z.output<typeof feedbackReviewSchema>) {
    return this.writing.review(u, id, dto);
  }
}
