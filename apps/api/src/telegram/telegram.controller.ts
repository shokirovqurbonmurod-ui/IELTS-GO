import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { PERMISSIONS, telegramAnnounceSchema, telegramNotifySchema } from '@ea/shared';
import { CurrentUser, Public, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { TelegramService, type TgUpdate } from './telegram.service.js';

/** The learner's own Telegram link. */
@ApiTags('telegram')
@ApiBearerAuth()
@Controller('telegram')
export class TelegramController {
  constructor(private readonly tg: TelegramService) {}

  @Get('me')
  @RequirePermissions(PERMISSIONS.LEARN)
  me(@CurrentUser() u: RequestUser) {
    return this.tg.me(u.id);
  }

  @Post('link')
  @RequirePermissions(PERMISSIONS.LEARN)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  link(@CurrentUser() u: RequestUser) {
    return this.tg.userCode(u.id);
  }

  @Patch('me')
  @RequirePermissions(PERMISSIONS.LEARN)
  notify(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(telegramNotifySchema)) dto: { notify: boolean }) {
    return this.tg.setNotify(u.id, dto.notify);
  }

  @Delete('me')
  @RequirePermissions(PERMISSIONS.LEARN)
  unlink(@CurrentUser() u: RequestUser) {
    return this.tg.unlink(u.id);
  }

  /** Telegram → us. Authenticated by the secret token Telegram echoes in a header. */
  @Post('webhook')
  @Public()
  @SkipThrottle()
  @HttpCode(200)
  @ApiExcludeEndpoint()
  async webhook(@Headers('x-telegram-bot-api-secret-token') secret: string | undefined, @Body() update: TgUpdate) {
    if (!this.tg.checkSecret(secret)) return { ok: false };
    if (update && typeof update === 'object' && typeof update.update_id === 'number') await this.tg.handle(update);
    return { ok: true };
  }
}

/** A teacher's class ↔ Telegram group link. */
@ApiTags('telegram')
@ApiBearerAuth()
@Controller('mentor/classes/:id/telegram')
@RequirePermissions(PERMISSIONS.CLASS_MANAGE)
export class ClassTelegramController {
  constructor(private readonly tg: TelegramService) {}

  @Get()
  status(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tg.classStatus(u, id);
  }

  @Post('code')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  code(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tg.classCode(u, id);
  }

  @Delete()
  unlink(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.tg.unlinkClass(u, id);
  }

  @Post('announce')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  announce(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(telegramAnnounceSchema)) dto: { text: string }) {
    return this.tg.announce(u, id, dto.text);
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin/telegram')
@RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
export class TelegramAdminController {
  constructor(private readonly tg: TelegramService) {}

  @Get()
  status() {
    return this.tg.adminStatus();
  }

  @Post('webhook')
  @HttpCode(200)
  webhook(@CurrentUser() u: RequestUser) {
    return this.tg.setupWebhook(u.id);
  }
}
