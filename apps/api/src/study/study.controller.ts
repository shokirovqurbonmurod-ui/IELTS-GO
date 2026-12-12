import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS, reviewSchema, vocabQuerySchema, type ReviewDto, type VocabQuery } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { StudyService } from './study.service.js';

@ApiTags('study')
@ApiBearerAuth()
@Controller()
@RequirePermissions(PERMISSIONS.LEARN)
export class StudyController {
  constructor(private readonly study: StudyService) {}

  @Get('grammar')
  @ApiOperation({ summary: 'Grammar Academy: every published topic, A1→C1' })
  topics(@CurrentUser() u: RequestUser) {
    return this.study.grammarTopics(u.id);
  }

  @Get('grammar/:slug')
  topic(@CurrentUser() u: RequestUser, @Param('slug') slug: string) {
    return this.study.grammarTopic(u.id, slug.slice(0, 120));
  }

  @Get('vocabulary')
  @ApiOperation({ summary: 'Word list from the courses with the learner’s SRS state' })
  words(@CurrentUser() u: RequestUser, @Query(new ZodValidationPipe(vocabQuerySchema)) q: VocabQuery) {
    return this.study.vocabulary(u.id, q);
  }

  @Get('vocabulary/review')
  @ApiOperation({ summary: 'Flashcards due now, then new words' })
  queue(@CurrentUser() u: RequestUser) {
    return this.study.reviewQueue(u.id);
  }

  @Post('vocabulary/review')
  @HttpCode(200)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  review(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(reviewSchema)) dto: ReviewDto) {
    return this.study.review(u.id, dto);
  }

  @Post('vocabulary/:id/save')
  @HttpCode(200)
  save(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.study.toggleSave(u.id, id);
  }

  @Get('progress')
  @ApiOperation({ summary: 'Learner progress report from real activity' })
  progress(@CurrentUser() u: RequestUser) {
    return this.study.progress(u.id);
  }
}
