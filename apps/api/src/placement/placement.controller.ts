import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS, placementBlockSchema, type PlacementBlockDto } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PlacementService } from './placement.service.js';

@ApiTags('placement')
@ApiBearerAuth()
@Controller('placement')
@RequirePermissions(PERMISSIONS.LEARN)
export class PlacementController {
  constructor(private readonly placement: PlacementService) {}

  @Get()
  @ApiOperation({ summary: 'Current placement state: not started, in progress (current block) or latest result' })
  state(@CurrentUser() user: RequestUser) {
    return this.placement.getState(user.id);
  }

  @Post('start')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Start (or resume) a placement attempt' })
  start(@CurrentUser() user: RequestUser) {
    return this.placement.start(user.id);
  }

  @Post(':attemptId/blocks')
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Submit answers for the current level block' })
  submit(
    @CurrentUser() user: RequestUser,
    @Param('attemptId', new ParseUUIDPipe()) attemptId: string,
    @Body(new ZodValidationPipe(placementBlockSchema)) dto: PlacementBlockDto,
  ) {
    return this.placement.submitBlock(user.id, attemptId, dto);
  }
}
