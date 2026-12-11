import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.LEARN)
  @ApiOperation({ summary: 'Student dashboard aggregate (real data only)' })
  get(@CurrentUser() user: RequestUser) {
    return this.dashboard.getForUser(user.id);
  }
}
