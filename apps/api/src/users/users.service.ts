import { Injectable, NotFoundException } from '@nestjs/common';
import type { OnboardingDto, UpdatePreferencesDto } from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const profile = await this.prisma.client.profile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException();
    return {
      fullName: profile.fullName,
      avatarUrl: profile.avatarUrl,
      locale: profile.locale,
      theme: profile.theme,
      timezone: profile.timezone,
      currentLevel: profile.currentLevel,
      targetLevel: profile.targetLevel,
      dailyGoalMinutes: profile.dailyGoalMinutes,
      dailyWordGoal: profile.dailyWordGoal,
      learningGoal: profile.learningGoal,
      targetIeltsBand: profile.targetIeltsBand === null ? null : Number(profile.targetIeltsBand),
      onboardedAt: profile.onboardedAt?.toISOString() ?? null,
      placementCompletedAt: profile.placementCompletedAt?.toISOString() ?? null,
    };
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    await this.prisma.client.profile.update({ where: { userId }, data: dto });
    return this.getProfile(userId);
  }

  /** Saves the onboarding answers. Re-submitting later simply updates the goals. */
  async completeOnboarding(userId: string, dto: OnboardingDto) {
    await this.prisma.client.profile.update({
      where: { userId },
      data: {
        learningGoal: dto.goal,
        targetLevel: dto.targetLevel,
        targetIeltsBand: dto.goal === 'IELTS' ? (dto.targetIeltsBand ?? null) : null,
        dailyWordGoal: dto.dailyWordGoal,
        dailyGoalMinutes: dto.dailyGoalMinutes,
        onboardedAt: new Date(),
      },
    });
    return this.getProfile(userId);
  }
}
