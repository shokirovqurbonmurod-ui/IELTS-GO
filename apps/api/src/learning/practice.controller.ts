import { BadRequestException, Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS, PRACTICE_KINDS, exerciseAttemptSchema, practiceQuerySchema, type ExerciseAttemptDto, type PracticeKind, type PracticeQuery } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PracticeService } from './practice.service.js';

function kindOf(k: string): PracticeKind {
  if (!(PRACTICE_KINDS as readonly string[]).includes(k)) throw new BadRequestException({ message: 'Unknown kind', code: 'practice.kind' });
  return k as PracticeKind;
}

@ApiTags('practice')
@ApiBearerAuth()
@Controller('practice')
@RequirePermissions(PERMISSIONS.LEARN)
export class PracticeController {
  constructor(private readonly practice: PracticeService) {}

  @Get(':kind')
  list(@CurrentUser() u: RequestUser, @Param('kind') kind: string, @Query(new ZodValidationPipe(practiceQuerySchema)) q: PracticeQuery) {
    return this.practice.list(u.id, kindOf(kind), q);
  }

  @Get(':kind/:id')
  view(@CurrentUser() u: RequestUser, @Param('kind') kind: string, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.practice.view(u.id, kindOf(kind), id);
  }

  @Post(':kind/:id/check')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  check(@CurrentUser() u: RequestUser, @Param('kind') kind: string, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(exerciseAttemptSchema)) dto: ExerciseAttemptDto) {
    return this.practice.check(u.id, kindOf(kind), id, dto);
  }
}
