import { Controller, Get, HttpCode, Injectable, Module, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS, type NavBadges, type NotificationsResponse } from '@ea/shared';
import { CurrentUser, type RequestUser } from '../common/decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChatModule } from '../chat/chat.module.js';
import { ChatService } from '../chat/chat.service.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chat: ChatService,
  ) {}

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

  /** Counters for the sidebar. Each one is scoped exactly like the page it links to. */
  async badges(user: RequestUser): Promise<NavBadges> {
    const db = this.prisma.client;
    const now = new Date();
    const canReview = user.permissions.includes(PERMISSIONS.FEEDBACK_REVIEW);
    const reviewScope = user.permissions.includes(PERMISSIONS.USER_MANAGE)
      ? { writingId: { not: null } }
      : { writingId: { not: null }, writing: { user: { classMemberships: { some: { class: { teacherId: user.id } } } } } };
    const canModerate = user.permissions.includes(PERMISSIONS.USER_MANAGE);
    const [notifications, vocabDue, reviews, notebookDue, chatUnread, chatReports] = await Promise.all([
      db.notification.count({ where: { userId: user.id, readAt: null } }),
      db.studentWord.count({ where: { userId: user.id, status: { not: 'NEW' }, nextReviewAt: { lte: now }, word: { status: 'PUBLISHED', isDemo: false } } }),
      canReview ? db.aiFeedback.count({ where: { ...reviewScope, reviewStatus: 'PENDING' } }) : Promise.resolve(0),
      // Same rule as the notebook page: words the learner added but never reviewed are due too.
      db.notebookEntry.count({ where: { userId: user.id, OR: [{ status: 'NEW' }, { nextReviewAt: { lte: now } }] } }),
      this.chat.unreadTotal(user.id),
      canModerate ? this.chat.openReports() : Promise.resolve(0),
    ]);
    return { notifications, vocabDue, reviews, notebookDue, chatUnread, chatReports };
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

  @Get('badges')
  badges(@CurrentUser() user: RequestUser) {
    return this.notifications.badges(user);
  }

  @Post('read')
  @HttpCode(204)
  readAll(@CurrentUser() user: RequestUser) {
    return this.notifications.readAll(user.id);
  }
}

@Module({ imports: [ChatModule], controllers: [NotificationsController], providers: [NotificationsService] })
export class NotificationsModule {}
