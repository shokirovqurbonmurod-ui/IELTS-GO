import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { onboardingSchema, updatePreferencesSchema, type OnboardingDto, type UpdatePreferencesDto } from '@ea/shared';
import { CurrentUser, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users/me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('profile')
  profile(@CurrentUser() user: RequestUser) {
    return this.users.getProfile(user.id);
  }

  @Patch('preferences')
  update(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updatePreferencesSchema)) dto: UpdatePreferencesDto,
  ) {
    return this.users.updatePreferences(user.id, dto);
  }

  @Post('onboarding')
  @HttpCode(200)
  onboarding(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(onboardingSchema)) dto: OnboardingDto,
  ) {
    return this.users.completeOnboarding(user.id, dto);
  }
}
