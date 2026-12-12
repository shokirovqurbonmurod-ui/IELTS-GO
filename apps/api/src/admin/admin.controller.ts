import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  PERMISSIONS,
  adminAuditQuerySchema,
  adminPaymentsQuerySchema,
  adminUsersQuerySchema,
  roleSchema,
  setUserRolesSchema,
  setUserStatusSchema,
  type AdminAuditQuery,
  type AdminPaymentsQuery,
  type AdminUsersQuery,
  type RoleDto,
  type SetUserRolesDto,
  type SetUserStatusDto,
} from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AdminService } from './admin.service.js';
import { ExecutiveService } from './executive.service.js';

/** Platform administration. Each route checks its own permission; custom roles combine them freely. */
@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly executive: ExecutiveService,
  ) {}

  @Get('executive')
  @RequirePermissions(PERMISSIONS.ANALYTICS_VIEW)
  executiveKpis() {
    return this.executive.kpis();
  }

  @Get('stats')
  @RequirePermissions(PERMISSIONS.ANALYTICS_VIEW)
  stats() {
    return this.admin.stats();
  }

  @Get('users')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  users(@Query(new ZodValidationPipe(adminUsersQuerySchema)) q: AdminUsersQuery) {
    return this.admin.users(q);
  }

  @Post('users/:id/status')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  setStatus(
    @CurrentUser() actor: RequestUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(setUserStatusSchema)) dto: SetUserStatusDto,
    @Req() req: Request,
  ) {
    return this.admin.setStatus(actor, id, dto.status, req.ip);
  }

  @Put('users/:id/roles')
  @RequirePermissions(PERMISSIONS.USER_MANAGE, PERMISSIONS.ROLE_MANAGE)
  setRoles(
    @CurrentUser() actor: RequestUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(setUserRolesSchema)) dto: SetUserRolesDto,
    @Req() req: Request,
  ) {
    return this.admin.setRoles(actor, id, dto.roles, req.ip);
  }

  @Get('roles')
  @RequirePermissions(PERMISSIONS.USER_MANAGE)
  roles() {
    return this.admin.roles();
  }

  @Post('roles')
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  createRole(@CurrentUser() actor: RequestUser, @Body(new ZodValidationPipe(roleSchema)) dto: RoleDto, @Req() req: Request) {
    return this.admin.createRole(actor, dto, req.ip);
  }

  @Put('roles/:id')
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  updateRole(
    @CurrentUser() actor: RequestUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(roleSchema)) dto: RoleDto,
    @Req() req: Request,
  ) {
    return this.admin.updateRole(actor, id, dto, req.ip);
  }

  @Delete('roles/:id')
  @HttpCode(204)
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  deleteRole(@CurrentUser() actor: RequestUser, @Param('id', new ParseUUIDPipe()) id: string, @Req() req: Request) {
    return this.admin.deleteRole(actor, id, req.ip);
  }

  @Get('payments')
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  payments(@Query(new ZodValidationPipe(adminPaymentsQuerySchema)) q: AdminPaymentsQuery) {
    return this.admin.payments(q);
  }

  @Get('audit')
  @RequirePermissions(PERMISSIONS.AUDIT_VIEW)
  audit(@Query(new ZodValidationPipe(adminAuditQuerySchema)) q: AdminAuditQuery) {
    return this.admin.auditLog(q);
  }
}
