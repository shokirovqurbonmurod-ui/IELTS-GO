import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PERMISSIONS } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { GamificationService } from './gamification.service.js';

@ApiTags('gamification')
@ApiBearerAuth()
@Controller('gamification')
@RequirePermissions(PERMISSIONS.LEARN)
export class GamificationController {
  constructor(private readonly gam: GamificationService) {}

  @Get()
  @ApiOperation({ summary: 'XP level, coins, streak & freezes, daily missions, weekly challenge, badges' })
  summary(@CurrentUser() user: RequestUser) {
    return this.gam.summary(user.id);
  }

  @Post('missions/:key/claim')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  claim(@CurrentUser() user: RequestUser, @Param('key') key: string) {
    return this.gam.claimMission(user.id, GamificationService.missionKey(key));
  }

  @Post('challenge/claim')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  claimChallenge(@CurrentUser() user: RequestUser) {
    return this.gam.claimChallenge(user.id);
  }

  @Post('shop/streak-freeze')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  buyFreeze(@CurrentUser() user: RequestUser) {
    return this.gam.buyStreakFreeze(user.id);
  }

  @Get('league')
  @ApiOperation({ summary: 'This week’s league group (joined with the first XP of the week)' })
  league(@CurrentUser() user: RequestUser) {
    return this.gam.league(user.id);
  }
}
