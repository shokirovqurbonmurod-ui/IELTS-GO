import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import {
  PERMISSIONS, chatDirectSchema, chatEditSchema, chatPageSchema, chatReportActionSchema, chatReportSchema, chatSendSchema, chatSettingsSchema,
  type ChatPageQuery, type ChatSendDto, type ChatSettingsDto,
} from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { ChatService } from './chat.service.js';

/** Messages between learners, their teachers and support. Every route checks membership. */
@ApiTags('chat')
@ApiBearerAuth()
@Controller('chat')
@RequirePermissions(PERMISSIONS.LEARN)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@CurrentUser() u: RequestUser) {
    return this.chat.list(u.id);
  }

  @Get('contacts')
  contacts(@CurrentUser() u: RequestUser, @Query('q') q = '') {
    return this.chat.contacts(u, String(q));
  }

  @Post('direct')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  direct(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(chatDirectSchema)) dto: { userId: string }) {
    return this.chat.openDirect(u, dto.userId);
  }

  @Get(':id')
  detail(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.chat.detail(u, id);
  }

  @Patch(':id')
  settings(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(chatSettingsSchema)) dto: ChatSettingsDto) {
    return this.chat.settings(u, id, dto);
  }

  @Get(':id/messages')
  messages(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string, @Query(new ZodValidationPipe(chatPageSchema)) q: ChatPageQuery) {
    return this.chat.messages(u, id, q);
  }

  @Post(':id/messages')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  send(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(chatSendSchema)) dto: ChatSendDto) {
    return this.chat.send(u, id, dto);
  }

  @Post(':id/read')
  @HttpCode(200)
  read(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.chat.read(u.id, id);
  }

  @Patch('messages/:messageId')
  edit(@CurrentUser() u: RequestUser, @Param('messageId', ParseUUIDPipe) messageId: string, @Body(new ZodValidationPipe(chatEditSchema)) dto: { body: string }) {
    return this.chat.edit(u, messageId, dto.body);
  }

  @Delete('messages/:messageId')
  remove(@CurrentUser() u: RequestUser, @Param('messageId', ParseUUIDPipe) messageId: string) {
    return this.chat.remove(u, messageId);
  }

  @Post('messages/:messageId/report')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  report(@CurrentUser() u: RequestUser, @Param('messageId', ParseUUIDPipe) messageId: string, @Body(new ZodValidationPipe(chatReportSchema)) dto: { reason: string }) {
    return this.chat.report(u, messageId, dto.reason);
  }
}

const statusSchema = z.object({ status: z.enum(['OPEN', 'ALL']).optional().default('OPEN') });

/** Moderation queue for reported chat messages. */
@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin/chat-reports')
@RequirePermissions(PERMISSIONS.USER_MANAGE)
export class ChatModerationController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  list(@Query(new ZodValidationPipe(statusSchema)) q: { status: 'OPEN' | 'ALL' }) {
    return this.chat.reports(q.status);
  }

  @Post(':id')
  @HttpCode(200)
  resolve(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(chatReportActionSchema)) dto: { action: 'hide' | 'dismiss' }) {
    return this.chat.resolve(u.id, id, dto.action);
  }
}
