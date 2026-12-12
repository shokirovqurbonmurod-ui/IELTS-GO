import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ADMIN_PAGE_SIZE,
  PLAN_RANK,
  ROLES,
  toLocalIsoDate,
  addDays,
  withinPermissions,
  type AdminAuditQuery,
  type AdminAuditRow,
  type AdminPaymentsQuery,
  type AdminPaymentsResponse,
  type AdminRole,
  type AdminStats,
  type AdminUserRow,
  type AdminUsersQuery,
  type Paged,
  type PermissionKey,
  type PlanKey,
  type RoleDto,
} from '@ea/shared';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RequestUser } from '../common/decorators.js';

const TZ = 'Asia/Tashkent';
const SYSTEM_ROLES = new Set<string>(ROLES);
const DAY = 86_400_000;

/** Start of the Tashkent calendar month containing `d`, offset by `delta` months, as a UTC instant. */
function tashkentMonthStart(d: Date, delta = 0): Date {
  const [y, m] = toLocalIsoDate(d, TZ).split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + delta, 1) - 5 * 3600_000);
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  /* ------------------------------ overview ------------------------------ */

  async stats(now = new Date()): Promise<AdminStats> {
    const today = toLocalIsoDate(now, TZ);
    const since14 = addDays(today, -13);
    const [total, new7d, new30d, suspended, activeToday, active7d, lessons7d, subs, revMonth, revPrev, signups, levels] = await Promise.all([
      this.db.user.count({ where: { status: { not: 'DELETED' } } }),
      this.db.user.count({ where: { createdAt: { gte: new Date(now.getTime() - 7 * DAY) } } }),
      this.db.user.count({ where: { createdAt: { gte: new Date(now.getTime() - 30 * DAY) } } }),
      this.db.user.count({ where: { status: 'SUSPENDED' } }),
      this.db.dailyActivity.count({ where: { date: new Date(today), OR: [{ minutes: { gt: 0 } }, { xp: { gt: 0 } }] } }),
      this.db.dailyActivity
        .groupBy({ by: ['userId'], where: { date: { gte: new Date(addDays(today, -6)) }, OR: [{ minutes: { gt: 0 } }, { xp: { gt: 0 } }] } })
        .then((r) => r.length),
      this.db.lessonProgress.count({ where: { completedAt: { gte: new Date(now.getTime() - 7 * DAY) } } }),
      this.db.subscription.findMany({
        where: { status: { in: ['ACTIVE', 'TRIALING'] }, currentPeriodEnd: { gt: now } },
        select: { status: true, plan: { select: { key: true } } },
      }),
      this.db.payment.aggregate({ _sum: { amount: true }, where: { status: 'SUCCEEDED', paidAt: { gte: tashkentMonthStart(now) } } }),
      this.db.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'SUCCEEDED', paidAt: { gte: tashkentMonthStart(now, -1), lt: tashkentMonthStart(now) } },
      }),
      this.db.$queryRaw<{ day: string; n: bigint }[]>`
        SELECT to_char(created_at AT TIME ZONE 'Asia/Tashkent', 'YYYY-MM-DD') AS day, count(*) AS n
        FROM users WHERE created_at >= ${new Date(`${since14}T00:00:00+05:00`)}
        GROUP BY 1`,
      this.db.profile.groupBy({ by: ['currentLevel'], _count: { _all: true } }),
    ]);

    const byPlan = new Map<string, { trialing: number; active: number }>();
    for (const s of subs) {
      const e = byPlan.get(s.plan.key) ?? { trialing: 0, active: 0 };
      if (s.status === 'TRIALING') e.trialing++;
      else e.active++;
      byPlan.set(s.plan.key, e);
    }
    const counts = new Map(signups.map((r) => [r.day, Number(r.n)]));
    return {
      users: { total, new7d, new30d, suspended },
      activeToday,
      active7d,
      lessonsCompleted7d: lessons7d,
      subscriptions: [...byPlan.entries()]
        .sort((a, b) => (PLAN_RANK[a[0] as PlanKey] ?? 0) - (PLAN_RANK[b[0] as PlanKey] ?? 0))
        .map(([plan, v]) => ({ plan, ...v })),
      revenueMonthUzs: Math.round((revMonth._sum.amount ?? 0) / 100),
      revenuePrevMonthUzs: Math.round((revPrev._sum.amount ?? 0) / 100),
      signups14d: Array.from({ length: 14 }, (_, i) => {
        const date = addDays(since14, i);
        return { date, count: counts.get(date) ?? 0 };
      }),
      levels: levels
        .map((l) => ({ level: l.currentLevel, count: l._count._all }))
        .sort((a, b) => (a.level ?? 'Z').localeCompare(b.level ?? 'Z')),
    };
  }

  /* ------------------------------ users ------------------------------ */

  async users(q: AdminUsersQuery, now = new Date()): Promise<Paged<AdminUserRow>> {
    const where = {
      status: q.status ? q.status : { not: 'DELETED' as const },
      ...(q.q
        ? { OR: [{ email: { contains: q.q, mode: 'insensitive' as const } }, { profile: { fullName: { contains: q.q, mode: 'insensitive' as const } } }] }
        : {}),
      ...(q.role ? { roles: { some: { role: { name: q.role } } } } : {}),
    };
    const [total, rows] = await Promise.all([
      this.db.user.count({ where }),
      this.db.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
        include: {
          profile: { select: { fullName: true, currentLevel: true } },
          roles: { include: { role: { select: { name: true } } } },
          subscriptions: { where: { status: { in: ['ACTIVE', 'TRIALING'] }, currentPeriodEnd: { gt: now } }, select: { plan: { select: { key: true } } } },
        },
      }),
    ]);
    const xp = await this.db.xpEvent.groupBy({ by: ['userId'], where: { userId: { in: rows.map((r) => r.id) } }, _sum: { amount: true } });
    const xpBy = new Map(xp.map((x) => [x.userId, x._sum.amount ?? 0]));
    return {
      total,
      page: q.page,
      pageSize: ADMIN_PAGE_SIZE,
      items: rows.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.profile?.fullName ?? '',
        status: u.status,
        roles: u.roles.map((r) => r.role.name).sort(),
        level: u.profile?.currentLevel ?? null,
        plan: u.subscriptions.map((s) => s.plan.key as PlanKey).sort((a, b) => PLAN_RANK[b] - PLAN_RANK[a])[0] ?? 'FREE',
        createdAt: u.createdAt.toISOString(),
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        xp: xpBy.get(u.id) ?? 0,
      })),
    };
  }

  /** Permissions a user currently holds through their roles. */
  private async permissionsOf(userId: string): Promise<string[]> {
    const rows = await this.db.rolePermission.findMany({
      where: { role: { users: { some: { userId } } } },
      select: { permission: { select: { key: true } } },
    });
    return [...new Set(rows.map((r) => r.permission.key))];
  }

  /** An actor may manage another user only if that user holds nothing the actor lacks. */
  async assertCanManage(actor: RequestUser, targetId: string) {
    if (actor.id === targetId) throw new ForbiddenException({ message: 'You cannot change your own account here', code: 'admin.self' });
    const target = await this.db.user.findUnique({ where: { id: targetId }, select: { id: true, status: true } });
    if (!target || target.status === 'DELETED') throw new NotFoundException({ message: 'User not found', code: 'admin.userNotFound' });
    if (!withinPermissions(actor.permissions, await this.permissionsOf(targetId))) {
      throw new ForbiddenException({ message: 'This user has more rights than you', code: 'admin.outranked' });
    }
    return target;
  }

  async setStatus(actor: RequestUser, userId: string, status: 'ACTIVE' | 'SUSPENDED', ip?: string) {
    const target = await this.assertCanManage(actor, userId);
    if (target.status === status) return { status };
    await this.db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { status, ...(status === 'ACTIVE' ? { failedLogins: 0, lockedUntil: null } : {}) } });
      // Suspension ends every session at the next token refresh (access tokens live at most 15 minutes).
      if (status === 'SUSPENDED') await tx.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
    });
    this.audit.log(status === 'SUSPENDED' ? 'admin.user.suspend' : 'admin.user.activate', { actorId: actor.id, entityType: 'user', entityId: userId, ip });
    return { status };
  }

  async setRoles(actor: RequestUser, userId: string, names: string[], ip?: string) {
    await this.assertCanManage(actor, userId);
    const unique = [...new Set(names)];
    const roles = await this.db.role.findMany({ where: { name: { in: unique } }, include: { permissions: { include: { permission: true } } } });
    if (roles.length !== unique.length) throw new BadRequestException({ message: 'Unknown role', code: 'role.notFound' });
    const granted = roles.flatMap((r) => r.permissions.map((p) => p.permission.key));
    if (!withinPermissions(actor.permissions, granted)) {
      throw new ForbiddenException({ message: 'You cannot grant rights you do not have', code: 'role.escalation' });
    }
    const before = await this.db.userRole.findMany({ where: { userId }, include: { role: { select: { name: true } } } });
    await this.db.$transaction([
      this.db.userRole.deleteMany({ where: { userId } }),
      this.db.userRole.createMany({ data: roles.map((r) => ({ userId, roleId: r.id })) }),
    ]);
    this.audit.log('admin.user.roles', {
      actorId: actor.id,
      entityType: 'user',
      entityId: userId,
      ip,
      metadata: { before: before.map((r) => r.role.name).sort(), after: unique.sort() },
    });
    return { roles: unique };
  }

  /* ------------------------------ roles ------------------------------ */

  async roles(): Promise<AdminRole[]> {
    const rows = await this.db.role.findMany({
      orderBy: { createdAt: 'asc' },
      include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
    });
    const order = (n: string) => (SYSTEM_ROLES.has(n) ? (ROLES as readonly string[]).indexOf(n) : 100);
    return rows
      .map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        system: SYSTEM_ROLES.has(r.name),
        permissions: r.permissions.map((p) => p.permission.key as PermissionKey).sort(),
        userCount: r._count.users,
      }))
      .sort((a, b) => order(a.name) - order(b.name) || a.name.localeCompare(b.name));
  }

  private assertGrantable(actor: RequestUser, perms: string[]) {
    if (!withinPermissions(actor.permissions, perms)) {
      throw new ForbiddenException({ message: 'You cannot grant rights you do not have', code: 'role.escalation' });
    }
  }

  async createRole(actor: RequestUser, dto: RoleDto, ip?: string) {
    this.assertGrantable(actor, dto.permissions);
    if (SYSTEM_ROLES.has(dto.name) || (await this.db.role.findUnique({ where: { name: dto.name } }))) {
      throw new ConflictException({ message: 'Role already exists', code: 'role.exists' });
    }
    const perms = await this.db.permission.findMany({ where: { key: { in: dto.permissions } } });
    const role = await this.db.role.create({
      data: { name: dto.name, description: dto.description ?? null, permissions: { create: perms.map((p) => ({ permissionId: p.id })) } },
    });
    this.audit.log('admin.role.create', { actorId: actor.id, entityType: 'role', entityId: role.id, ip, metadata: { name: dto.name, permissions: dto.permissions } });
    return { id: role.id };
  }

  private async customRole(id: string) {
    const role = await this.db.role.findUnique({ where: { id }, include: { permissions: { include: { permission: true } } } });
    if (!role) throw new NotFoundException({ message: 'Role not found', code: 'role.notFound' });
    if (SYSTEM_ROLES.has(role.name)) throw new ForbiddenException({ message: 'Built-in roles are read-only', code: 'role.system' });
    return role;
  }

  async updateRole(actor: RequestUser, id: string, dto: RoleDto, ip?: string) {
    const role = await this.customRole(id);
    // Both the old and the new permission sets must be within the actor's own rights.
    this.assertGrantable(actor, [...dto.permissions, ...role.permissions.map((p) => p.permission.key)]);
    if (dto.name !== role.name && (SYSTEM_ROLES.has(dto.name) || (await this.db.role.findUnique({ where: { name: dto.name } })))) {
      throw new ConflictException({ message: 'Role already exists', code: 'role.exists' });
    }
    const perms = await this.db.permission.findMany({ where: { key: { in: dto.permissions } } });
    await this.db.$transaction([
      this.db.rolePermission.deleteMany({ where: { roleId: id } }),
      this.db.role.update({
        where: { id },
        data: { name: dto.name, description: dto.description ?? null, permissions: { create: perms.map((p) => ({ permissionId: p.id })) } },
      }),
    ]);
    this.audit.log('admin.role.update', { actorId: actor.id, entityType: 'role', entityId: id, ip, metadata: { name: dto.name, permissions: dto.permissions } });
    return { id };
  }

  async deleteRole(actor: RequestUser, id: string, ip?: string) {
    const role = await this.customRole(id);
    this.assertGrantable(actor, role.permissions.map((p) => p.permission.key));
    if (await this.db.userRole.count({ where: { roleId: id } })) {
      throw new ConflictException({ message: 'Role is assigned to users', code: 'role.inUse' });
    }
    await this.db.role.delete({ where: { id } });
    this.audit.log('admin.role.delete', { actorId: actor.id, entityType: 'role', entityId: id, ip, metadata: { name: role.name } });
  }

  /* ------------------------------ payments ------------------------------ */

  async payments(q: AdminPaymentsQuery, now = new Date()): Promise<AdminPaymentsResponse> {
    const where = { ...(q.status ? { status: q.status } : {}), ...(q.provider ? { provider: q.provider } : {}) };
    const since = tashkentMonthStart(now, -5);
    const [total, rows, monthly] = await Promise.all([
      this.db.payment.count({ where }),
      this.db.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
        include: { user: { select: { email: true, profile: { select: { fullName: true } } } } },
      }),
      this.db.$queryRaw<{ month: string; amount: bigint; n: bigint }[]>`
        SELECT to_char(paid_at AT TIME ZONE 'Asia/Tashkent', 'YYYY-MM') AS month, sum(amount) AS amount, count(*) AS n
        FROM payments WHERE status = 'SUCCEEDED' AND paid_at >= ${since}
        GROUP BY 1`,
    ]);
    const byMonth = new Map(monthly.map((m) => [m.month, m]));
    return {
      total,
      page: q.page,
      pageSize: ADMIN_PAGE_SIZE,
      items: rows.map((p) => ({
        id: p.id,
        createdAt: p.createdAt.toISOString(),
        paidAt: p.paidAt?.toISOString() ?? null,
        email: p.user.email,
        fullName: p.user.profile?.fullName ?? '',
        planKey: p.planKey,
        months: p.months,
        amountUzs: Math.round(p.amount / 100),
        discountPct: p.discountPct,
        provider: p.provider,
        status: p.status,
      })),
      monthly: Array.from({ length: 6 }, (_, i) => {
        const month = toLocalIsoDate(new Date(tashkentMonthStart(now, i - 5).getTime() + 6 * 3600_000), TZ).slice(0, 7);
        const m = byMonth.get(month);
        return { month, amountUzs: m ? Math.round(Number(m.amount) / 100) : 0, count: m ? Number(m.n) : 0 };
      }),
    };
  }

  /* ------------------------------ audit ------------------------------ */

  async auditLog(q: AdminAuditQuery): Promise<Paged<AdminAuditRow>> {
    const where = q.action ? { action: { startsWith: q.action } } : {};
    const [total, rows] = await Promise.all([
      this.db.auditLog.count({ where }),
      this.db.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * ADMIN_PAGE_SIZE,
        take: ADMIN_PAGE_SIZE,
        include: { actor: { select: { email: true } } },
      }),
    ]);
    return {
      total,
      page: q.page,
      pageSize: ADMIN_PAGE_SIZE,
      items: rows.map((r) => ({
        id: r.id,
        createdAt: r.createdAt.toISOString(),
        action: r.action,
        actor: r.actor?.email ?? null,
        entityType: r.entityType,
        entityId: r.entityId,
        ip: r.ipAddress,
      })),
    };
  }
}
