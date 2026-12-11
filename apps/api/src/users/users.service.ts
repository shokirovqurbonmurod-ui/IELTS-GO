import { Injectable, NotFoundException } from '@nestjs/common';
import type { UpdatePreferencesDto } from '@ea/shared';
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
    };
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    await this.prisma.client.profile.update({ where: { userId }, data: dto });
    return this.getProfile(userId);
  }
}
