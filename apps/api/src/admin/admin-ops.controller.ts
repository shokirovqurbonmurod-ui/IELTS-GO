import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { z } from 'zod';
import {
  PERMISSIONS,
  adminQuestionsQuerySchema,
  adminSubsQuerySchema,
  broadcastSchema,
  grantSubscriptionSchema,
  segmentSchema,
  setContentStatusSchema,
  type AdminQuestionsQuery,
  type AdminSubsQuery,
  type BroadcastDto,
  type GrantSubscriptionDto,
  type Segment,
  type SetContentStatusDto,
} from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AdminOpsService } from './admin-ops.service.js';

const pageSchema = z.object({ page: z.coerce.number().int().min(1).max(10_000).default(1) });

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminOpsController {
  constructor(private readonly ops: AdminOpsService) {}

  /* analytics */
  @Get('analytics/activity')
  @RequirePermissions(PERMISSIONS.ANALYTICS_VIEW)
  activity() {
    return this.ops.activity();
  }

  @Get('analytics/lessons')
  @RequirePermissions(PERMISSIONS.ANALYTICS_VIEW)
  lessons() {
    return this.ops.lessons();
  }

  @Get('analytics/placement')
  @RequirePermissions(PERMISSIONS.ANALYTICS_VIEW)
  placement() {
    return this.ops.placement();
  }

  @Get('analytics/gamification')
  @RequirePermissions(PERMISSIONS.ANALYTICS_VIEW)
  gamification() {
    return this.ops.gamification();
  }

  /* sessions */
  @Get('sessions')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  sessions(@Query(new ZodValidationPipe(pageSchema)) q: { page: number }) {
    return this.ops.sessions(q.page);
  }

  @Post('sessions/:familyId/revoke')
  @HttpCode(204)
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  revoke(@CurrentUser() actor: RequestUser, @Param('familyId', new ParseUUIDPipe()) familyId: string, @Req() req: Request) {
    return this.ops.revokeSession(actor, familyId, req.ip);
  }

  /* content */
  @Get('content/courses')
  @RequirePermissions(PERMISSIONS.CONTENT_EDIT)
  courses() {
    return this.ops.courses();
  }

  @Post('content/lessons/:id/status')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.CONTENT_PUBLISH)
  lessonStatus(
    @CurrentUser() actor: RequestUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(setContentStatusSchema)) dto: SetContentStatusDto,
    @Req() req: Request,
  ) {
    return this.ops.setContentStatus(actor, 'lesson', id, dto.status, req.ip);
  }

  @Post('content/units/:id/status')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.CONTENT_PUBLISH)
  unitStatus(
    @CurrentUser() actor: RequestUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(setContentStatusSchema)) dto: SetContentStatusDto,
    @Req() req: Request,
  ) {
    return this.ops.setContentStatus(actor, 'unit', id, dto.status, req.ip);
  }

  @Get('questions')
  @RequirePermissions(PERMISSIONS.QUESTION_BANK_MANAGE)
  questions(@Query(new ZodValidationPipe(adminQuestionsQuerySchema)) q: AdminQuestionsQuery) {
    return this.ops.questions(q);
  }

  /* subscriptions */
  @Get('subscriptions')
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  subscriptions(@Query(new ZodValidationPipe(adminSubsQuerySchema)) q: AdminSubsQuery) {
    return this.ops.subscriptions(q);
  }

  @Post('subscriptions')
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  grant(@CurrentUser() actor: RequestUser, @Body(new ZodValidationPipe(grantSubscriptionSchema)) dto: GrantSubscriptionDto, @Req() req: Request) {
    return this.ops.grantSubscription(actor, dto, req.ip);
  }

  @Post('subscriptions/:id/cancel')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  cancel(@CurrentUser() actor: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Req() req: Request) {
    return this.ops.cancelSubscription(actor, id, req.ip);
  }

  /* marketing */
  @Post('notifications/preview')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  preview(@Body(new ZodValidationPipe(z.object({ segment: segmentSchema }))) dto: { segment: Segment }) {
    return this.ops.previewSegment(dto.segment);
  }

  @Post('notifications')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  broadcast(@CurrentUser() actor: RequestUser, @Body(new ZodValidationPipe(broadcastSchema)) dto: BroadcastDto, @Req() req: Request) {
    return this.ops.broadcast(actor, dto, req.ip);
  }

  @Get('notifications/history')
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  history() {
    return this.ops.broadcastHistory();
  }

  /* system */
  @Get('system')
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  system() {
    return this.ops.system();
  }
}
