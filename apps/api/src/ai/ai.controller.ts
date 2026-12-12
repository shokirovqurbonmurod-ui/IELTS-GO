import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS, aiMessageSchema, aiStartSchema, speakingQuerySchema, speakingSubmitSchema, type AiMessageDto, type SpeakingQuery } from '@ea/shared';
import type { z } from 'zod';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AiService } from './ai.service.js';
import { SpeakingService } from '../speaking/speaking.service.js';

@ApiTags('ai')
@ApiBearerAuth()
@Controller()
@RequirePermissions(PERMISSIONS.LEARN)
export class AiController {
  constructor(
    private readonly ai: AiService,
    private readonly speaking: SpeakingService,
  ) {}

  @Get('ai/status')
  @RequirePermissions(PERMISSIONS.AI_USE)
  status(@CurrentUser() u: RequestUser) {
    return this.ai.status(u.id);
  }

  @Get('ai/conversations')
  @RequirePermissions(PERMISSIONS.AI_USE)
  list(@CurrentUser() u: RequestUser) {
    return this.ai.list(u.id);
  }

  @Post('ai/conversations')
  @RequirePermissions(PERMISSIONS.AI_USE)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  start(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(aiStartSchema)) dto: z.infer<typeof aiStartSchema>) {
    return this.ai.start(u.id, dto.agent);
  }

  @Get('ai/conversations/:id')
  @RequirePermissions(PERMISSIONS.AI_USE)
  get(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.ai.get(u.id, id);
  }

  @Delete('ai/conversations/:id')
  @RequirePermissions(PERMISSIONS.AI_USE)
  remove(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.ai.remove(u.id, id);
  }

  @Post('ai/conversations/:id/messages')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.AI_USE)
  @Throttle({ default: { limit: 12, ttl: 60_000 } })
  @ApiOperation({ summary: 'Send a message to the AI teacher (counts toward the daily limit)' })
  send(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(aiMessageSchema)) dto: AiMessageDto) {
    return this.ai.send(u.id, id, dto.content);
  }

  @Get('speaking/tasks')
  tasks(@CurrentUser() u: RequestUser, @Query(new ZodValidationPipe(speakingQuerySchema)) q: SpeakingQuery) {
    return this.speaking.tasks(u.id, q);
  }

  @Get('speaking/tasks/:id')
  task(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.speaking.task(u.id, id);
  }

  @Get('speaking/attempts')
  history(@CurrentUser() u: RequestUser, @Query('task') task?: string) {
    return this.speaking.history(u.id, task && /^[0-9a-f-]{36}$/i.test(task) ? task : undefined);
  }

  @Post('speaking/tasks/:id/attempts')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit a spoken answer (transcript); AI feedback when available' })
  submit(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(speakingSubmitSchema)) dto: z.output<typeof speakingSubmitSchema>) {
    return this.speaking.submit(u.id, id, dto);
  }
}
