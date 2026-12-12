import { Controller, Get, HttpCode, Injectable, Module, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { NotificationsResponse } from '@ea/shared';
import { CurrentUser, type RequestUser } from '../common/decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<NotificationsResponse> {
    const [unread, rows] = await Promise.all([
      this.prisma.client.notification.count({ where: { userId, readAt: null } }),
      this.prisma.client.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);
    return {
      unread,
      items: rows.map((n) => ({ id: n.id, type: n.type, title: n.title, body: n.body, link: n.link, createdAt: n.createdAt.toISOString(), read: !!n.readAt })),
    };
  }

  async readAll(userId: string) {
    await this.prisma.client.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
  }
}

/** The signed-in user's own in-app notifications (any role). */
@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.notifications.list(user.id);
  }

  @Post('read')
  @HttpCode(204)
  readAll(@CurrentUser() user: RequestUser) {
    return this.notifications.readAll(user.id);
  }
}

@Module({ controllers: [NotificationsController], providers: [NotificationsService] })
export class NotificationsModule {}
