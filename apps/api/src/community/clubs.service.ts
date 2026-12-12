import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@ea/database';
import { CLUB_MAX_DAYS_AHEAD, PERMISSIONS, type ClubQuery, type ClubView, clubSchema } from '@ea/shared';
import type { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { RequestUser } from '../common/decorators.js';

type ClubInput = z.output<typeof clubSchema>;
const include = {
  host: { select: { profile: { select: { fullName: true } } } },
  rsvps: { select: { userId: true, user: { select: { profile: { select: { fullName: true } } } } }, orderBy: { createdAt: 'asc' } },
  _count: { select: { rsvps: true } },
} satisfies Prisma.SpeakingClubInclude;
/** Language-neutral date for notifications: 24.12.2026 18:00 (Tashkent). */
const tashkent = (d: Date) => d.toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
type Row = Prisma.SpeakingClubGetPayload<{ include: typeof include }>;

/**
 * Community speaking clubs. Mentors (club.host) schedule a call on a topic;
 * learners reserve a seat. The meeting link is shown only to members and the host.
 */
@Injectable()
export class ClubsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}
  private get db() {
    return this.prisma.client;
  }

  private view(c: Row, me: string): ClubView {
    const joined = c.rsvps.some((r) => r.userId === me);
    const isHost = c.hostId === me;
    return {
      id: c.id,
      title: c.title,
      topic: c.topic,
      description: c.description,
      level: c.level,
      prompts: c.prompts,
      startsAt: c.startsAt.toISOString(),
      durationMin: c.durationMin,
      capacity: c.capacity,
      going: c._count.rsvps,
      joined,
      isHost,
      host: c.host.profile?.fullName ?? '—',
      meetingUrl: (joined || isHost) && !c.cancelledAt ? c.meetingUrl : null,
      cancelled: !!c.cancelledAt,
      attendees: isHost ? c.rsvps.map((r) => r.user.profile?.fullName ?? '—') : null,
    };
  }

  async list(me: string, q: ClubQuery, now = new Date()): Promise<ClubView[]> {
    // A club stays "upcoming" until it ends.
    const live = { endsAfter: new Date(now.getTime() - 180 * 60_000) };
    const where: Prisma.SpeakingClubWhereInput =
      q.scope === 'mine'
        ? { rsvps: { some: { userId: me } }, startsAt: { gte: live.endsAfter } }
        : q.scope === 'hosting'
          ? { hostId: me, startsAt: { gte: live.endsAfter } }
          : q.scope === 'past'
            ? { startsAt: { lt: now }, OR: [{ hostId: me }, { rsvps: { some: { userId: me } } }] }
            : { cancelledAt: null, startsAt: { gte: live.endsAfter } };
    const rows = await this.db.speakingClub.findMany({
      where: { ...where, ...(q.level ? { level: q.level } : {}) },
      orderBy: { startsAt: q.scope === 'past' ? 'desc' : 'asc' },
      take: 60,
      include,
    });
    // Hide upcoming clubs that already ended (duration varies per club).
    return rows
      .filter((c) => q.scope === 'past' || c.startsAt.getTime() + c.durationMin * 60_000 > now.getTime())
      .map((c) => this.view(c, me));
  }

  private checkTime(dto: ClubInput, now: Date) {
    const t = new Date(dto.startsAt).getTime();
    if (t < now.getTime() + 5 * 60_000 || t > now.getTime() + CLUB_MAX_DAYS_AHEAD * 86_400_000) {
      throw new BadRequestException({ message: 'Start time out of range', code: 'club.startsAt' });
    }
  }

  private async own(user: RequestUser, id: string) {
    const c = await this.db.speakingClub.findUnique({ where: { id }, include });
    if (!c) throw new NotFoundException({ message: 'Club not found', code: 'club.notFound' });
    if (c.hostId !== user.id && !user.permissions.includes(PERMISSIONS.USER_MANAGE)) {
      throw new ForbiddenException({ message: 'Not your club', code: 'club.notYours' });
    }
    return c;
  }

  async create(user: RequestUser, dto: ClubInput, ip?: string, now = new Date()) {
    this.checkTime(dto, now);
    const c = await this.db.speakingClub.create({ data: { ...dto, startsAt: new Date(dto.startsAt), hostId: user.id }, include });
    await this.audit.log('club.create', { actorId: user.id, entityType: 'speaking_club', entityId: c.id, ip, metadata: { title: c.title } });
    return this.view(c, user.id);
  }

  async update(user: RequestUser, id: string, dto: ClubInput, now = new Date()) {
    const prev = await this.own(user, id);
    if (prev.cancelledAt) throw new ConflictException({ message: 'Club cancelled', code: 'club.cancelled' });
    this.checkTime(dto, now);
    if (dto.capacity < prev._count.rsvps) throw new ConflictException({ message: 'Capacity below members', code: 'club.capacityBelow' });
    const c = await this.db.speakingClub.update({ where: { id }, data: { ...dto, startsAt: new Date(dto.startsAt) }, include });
    return this.view(c, user.id);
  }

  async cancel(user: RequestUser, id: string, ip?: string) {
    const c = await this.own(user, id);
    if (c.cancelledAt) return { ok: true };
    await this.db.$transaction([
      this.db.speakingClub.update({ where: { id }, data: { cancelledAt: new Date() } }),
      this.db.notification.createMany({
        data: c.rsvps.map((r) => ({ userId: r.userId, type: 'SYSTEM' as const, title: `✕ ${c.title}`, body: `${tashkent(c.startsAt)} · ${c.topic}`, link: '/community' })),
      }),
    ]);
    await this.audit.log('club.cancel', { actorId: user.id, entityType: 'speaking_club', entityId: id, ip });
    return { ok: true };
  }

  async join(me: string, id: string, now = new Date()) {
    return this.db.$transaction(async (tx) => {
      // Lock the club row so two last-seat requests cannot both succeed.
      await tx.$queryRaw`SELECT id FROM speaking_clubs WHERE id = ${id}::uuid FOR UPDATE`;
      const c = await tx.speakingClub.findUnique({ where: { id }, select: { hostId: true, capacity: true, cancelledAt: true, startsAt: true, durationMin: true, _count: { select: { rsvps: true } } } });
      if (!c) throw new NotFoundException({ message: 'Club not found', code: 'club.notFound' });
      if (c.cancelledAt) throw new ConflictException({ message: 'Club cancelled', code: 'club.cancelled' });
      if (c.startsAt.getTime() + c.durationMin * 60_000 < now.getTime()) throw new ConflictException({ message: 'Club is over', code: 'club.over' });
      if (c.hostId === me) throw new ConflictException({ message: 'You host this club', code: 'club.ownClub' });
      const already = await tx.clubRsvp.findUnique({ where: { clubId_userId: { clubId: id, userId: me } } });
      if (already) return { ok: true };
      if (c._count.rsvps >= c.capacity) throw new ConflictException({ message: 'Club is full', code: 'club.full' });
      await tx.clubRsvp.create({ data: { clubId: id, userId: me } });
      return { ok: true };
    });
  }

  async leave(me: string, id: string) {
    await this.db.clubRsvp.deleteMany({ where: { clubId: id, userId: me } });
    return { ok: true };
  }
}

