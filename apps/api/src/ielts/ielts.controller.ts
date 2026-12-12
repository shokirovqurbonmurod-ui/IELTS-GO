import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS, mockSubmitSchema, type MockSubmitDto } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { IeltsService } from './ielts.service.js';

@ApiTags('ielts')
@ApiBearerAuth()
@Controller('ielts')
@RequirePermissions(PERMISSIONS.LEARN)
export class IeltsController {
  constructor(private readonly ielts: IeltsService) {}

  @Get('listening')
  @ApiOperation({ summary: 'Full IELTS-format listening tests with the user’s results' })
  list(@CurrentUser() u: RequestUser) {
    return this.ielts.list(u.id);
  }

  @Post('listening/:slug/start')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  start(@CurrentUser() u: RequestUser, @Param('slug') slug: string) {
    return this.ielts.start(u.id, slug.slice(0, 120));
  }

  @Post('attempts/:id/submit')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  submit(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Body(new ZodValidationPipe(mockSubmitSchema)) dto: MockSubmitDto) {
    return this.ielts.submit(u.id, id, dto);
  }

  @Post('attempts/:id/abandon')
  @HttpCode(204)
  abandon(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.ielts.abandon(u.id, id);
  }

  @Get('attempts/:id')
  attempt(@CurrentUser() u: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.ielts.attempt(u.id, id);
  }
}
