import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  PERMISSIONS, notebookEntrySchema, notebookPatchSchema, notebookQuerySchema, notebookReviewSchema,
  type NotebookEntryDto, type NotebookPatchDto, type NotebookQuery, type ReviewGrade,
} from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { NotebookService } from './notebook.service.js';

/** The signed-in learner's own word notebook. Every route is scoped to the caller. */
@ApiTags('notebook')
@ApiBearerAuth()
@Controller('notebook')
@RequirePermissions(PERMISSIONS.LEARN)
export class NotebookController {
  constructor(private readonly notebook: NotebookService) {}

  @Get()
  list(@CurrentUser() u: RequestUser, @Query(new ZodValidationPipe(notebookQuerySchema)) q: NotebookQuery) {
    return this.notebook.list(u.id, q);
  }

  @Get('lookup')
  lookup(@CurrentUser() u: RequestUser, @Query('term') term = '') {
    return this.notebook.lookup(u.id, String(term).slice(0, 120));
  }

  @Get('review')
  queue(@CurrentUser() u: RequestUser) {
    return this.notebook.reviewQueue(u.id);
  }

  @Get('export')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  all(@CurrentUser() u: RequestUser) {
    return this.notebook.all(u.id);
  }

  @Post()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  create(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(notebookEntrySchema)) dto: NotebookEntryDto) {
    return this.notebook.create(u.id, dto);
  }

  @Post('words/:wordId')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  addWord(@CurrentUser() u: RequestUser, @Param('wordId', new ParseUUIDPipe()) wordId: string) {
    return this.notebook.addWord(u.id, wordId);
  }

  @Patch(':id')
  update(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(notebookPatchSchema)) dto: NotebookPatchDto) {
    return this.notebook.update(u.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.notebook.remove(u.id, id);
  }

  @Post(':id/review')
  review(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(notebookReviewSchema)) dto: { grade: ReviewGrade }) {
    return this.notebook.review(u.id, id, dto.grade);
  }
}
