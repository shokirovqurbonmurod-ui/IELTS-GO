import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  PERMISSIONS,
  completeLessonSchema,
  exerciseAttemptSchema,
  type CompleteLessonDto,
  type ExerciseAttemptDto,
} from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { LearningService } from './learning.service.js';

@ApiTags('learning')
@ApiBearerAuth()
@Controller()
@RequirePermissions(PERMISSIONS.LEARN)
export class LearningController {
  constructor(private readonly learning: LearningService) {}

  @Get('learning/path')
  @ApiOperation({ summary: 'A1→C1 path with unit/lesson lock state for the current learner' })
  path(@CurrentUser() user: RequestUser) {
    return this.learning.getPath(user.id);
  }

  @Get('lessons/:lessonId')
  @ApiOperation({ summary: 'Lesson content and exercises (answers are never included)' })
  lesson(@CurrentUser() user: RequestUser, @Param('lessonId', new ParseUUIDPipe()) lessonId: string) {
    return this.learning.getLesson(user.id, lessonId);
  }

  @Post('lessons/:lessonId/exercises/:exerciseId/attempts')
  @HttpCode(200)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit an exercise; returns per-question results with explanations' })
  attempt(
    @CurrentUser() user: RequestUser,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Param('exerciseId', new ParseUUIDPipe()) exerciseId: string,
    @Body(new ZodValidationPipe(exerciseAttemptSchema)) dto: ExerciseAttemptDto,
  ) {
    return this.learning.attempt(user.id, lessonId, exerciseId, dto);
  }

  @Post('lessons/:lessonId/complete')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Complete a lesson (unit test needs the pass mark); awards XP once' })
  complete(
    @CurrentUser() user: RequestUser,
    @Param('lessonId', new ParseUUIDPipe()) lessonId: string,
    @Body(new ZodValidationPipe(completeLessonSchema)) dto: CompleteLessonDto,
  ) {
    return this.learning.complete(user.id, lessonId, dto);
  }
}
