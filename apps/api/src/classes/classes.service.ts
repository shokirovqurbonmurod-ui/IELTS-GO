import { randomInt } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  JOIN_CODE_ALPHABET,
  PERMISSIONS,
  addDays,
  toLocalIsoDate,
  weekStartOf,
  type AssignmentDetail,
  type AssignmentDto,
  type AssignmentRow,
  type AttendanceDto,
  type AttendanceSheet,
  type ClassDetail,
  type ClassDto,
  type ClassMemberRow,
  type ClassSummary,
  type GradeDto,
  type MyClass,
  type SubmissionRow,
} from '@ea/shared';
import { AuditService } from '../audit/audit.service.js';
import { TelegramService } from '../telegram/telegram.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RequestUser } from '../common/decorators.js';

const TZ = 'Asia/Tashkent';
type Target = { type: 'lesson'; id: string } | { type: 'text' };
type Status = SubmissionRow['status'];

function newCode() {
  return Array.from({ length: 6 }, () => JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)]).join('');
}

@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly telegram: TelegramService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  /* ------------------------------ helpers ------------------------------ */

  /** The class, if the actor teaches it (admins with user.manage may manage any class). */
  private async ownClass(actor: RequestUser, classId: string) {
    const c = await this.db.class.findUnique({ where: { id: classId } });
    if (!c) throw new NotFoundException({ message: 'Class not found', code: 'class.notFound' });
    if (c.teacherId !== actor.id && !actor.permissions.includes(PERMISSIONS.USER_MANAGE)) {
      throw new ForbiddenException({ message: 'Not your class', code: 'class.notYours' });
    }
    return c;
  }

  private async ownAssignment(actor: RequestUser, id: string) {
    const a = await this.db.assignment.findUnique({ where: { id } });
    if (!a) throw new NotFoundException({ message: 'Assignment not found', code: 'assignment.notFound' });
    await this.ownClass(actor, a.classId);
    return a;
  }

  private target(json: unknown): Target {
    const t = json as Target;
    return t?.type === 'lesson' ? t : { type: 'text' };
  }

  private async uniqueCode(): Promise<string> {
    for (let i = 0; i < 10; i++) {
      const code = newCode();
      if (!(await this.db.class.findUnique({ where: { joinCode: code } }))) return code;
    }
    throw new ConflictException({ message: 'Could not allocate a code', code: 'class.codeBusy' });
  }

  private summary(c: {
    id: string;
    name: string;
    level: string | null;
    description: string | null;
    meetingUrl: string | null;
    scheduleDays: number[];
    scheduleTime: string | null;
    durationMin: number;
    joinCode: string;
    archived: boolean;
    teacher: { id: string; profile: { fullName: string } | null };
    _count: { members: number };
    assignments: { dueAt: Date | null }[];
  }): ClassSummary {
    const now = Date.now();
    return {
      id: c.id,
      name: c.name,
      level: c.level,
      description: c.description,
      meetingUrl: c.meetingUrl,
      scheduleDays: [...c.scheduleDays].sort(),
      scheduleTime: c.scheduleTime,
      durationMin: c.durationMin,
      joinCode: c.joinCode,
      archived: c.archived,
      memberCount: c._count.members,
      teacher: { id: c.teacher.id, fullName: c.teacher.profile?.fullName ?? '' },
      openAssignments: c.assignments.filter((a) => !a.dueAt || a.dueAt.getTime() > now).length,
    };
  }

  private readonly summaryInclude = {
    teacher: { select: { id: true, profile: { select: { fullName: true } } } },
    _count: { select: { members: true } },
    assignments: { select: { dueAt: true } },
  } as const;

  /** Status of every member for a set of assignments: lesson ones come from real lesson progress. */
  private async statuses(assignments: { id: string; target: unknown }[], userIds: string[]) {
    const lessonIds = assignments.map((a) => this.target(a.target)).flatMap((t) => (t.type === 'lesson' ? [t.id] : []));
    const [subs, progress] = await Promise.all([
      this.db.assignmentSubmission.findMany({ where: { assignmentId: { in: assignments.map((a) => a.id) }, userId: { in: userIds } } }),
      lessonIds.length
        ? this.db.lessonProgress.findMany({ where: { lessonId: { in: lessonIds }, userId: { in: userIds }, completedAt: { not: null } }, select: { lessonId: true, userId: true, score: true } })
        : Promise.resolve([]),
    ]);
    const sub = new Map(subs.map((s) => [`${s.assignmentId}:${s.userId}`, s]));
    const prog = new Map(progress.map((p) => [`${p.lessonId}:${p.userId}`, p]));
    return (a: { id: string; target: unknown }, userId: string) => {
      const t = this.target(a.target);
      const s = sub.get(`${a.id}:${userId}`);
      if (t.type === 'lesson') {
        const p = prog.get(`${t.id}:${userId}`);
        return { status: (p ? 'done' : 'pending') as Status, answer: null, submittedAt: null, score: p?.score == null ? null : Math.round(Number(p.score)), note: s?.teacherNote ?? null };
      }
      const status: Status = s?.reviewedAt ? 'reviewed' : s?.submittedAt ? 'submitted' : 'pending';
      return { status, answer: s?.answer ?? null, submittedAt: s?.submittedAt?.toISOString() ?? null, score: s?.score == null ? null : Math.round(Number(s.score)), note: s?.teacherNote ?? null };
    };
  }

  private async lessonTitles(assignments: { target: unknown }[]) {
    const ids = assignments.map((a) => this.target(a.target)).flatMap((t) => (t.type === 'lesson' ? [t.id] : []));
    const rows = ids.length ? await this.db.lesson.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } }) : [];
    return new Map(rows.map((r) => [r.id, r.title]));
  }

  private async notify(userIds: string[], type: 'ASSIGNMENT' | 'FEEDBACK', title: string, body: string, link: string) {
    if (!userIds.length) return;
    await this.db.notification.createMany({ data: userIds.map((userId) => ({ userId, type, title, body, link })) });
  }

  /* ------------------------------ mentor: classes ------------------------------ */

  async myClasses(actor: RequestUser): Promise<ClassSummary[]> {
    const rows = await this.db.class.findMany({ where: { teacherId: actor.id }, orderBy: [{ archived: 'asc' }, { createdAt: 'desc' }], include: this.summaryInclude });
    return rows.map((c) => this.summary(c));
  }

  async create(actor: RequestUser, dto: ClassDto, ip?: string) {
    const c = await this.db.class.create({
      data: {
        teacherId: actor.id,
        name: dto.name,
        level: dto.level ?? null,
        description: dto.description ?? null,
        meetingUrl: dto.meetingUrl ?? null,
        scheduleDays: [...new Set(dto.scheduleDays)],
        scheduleTime: dto.scheduleTime ?? null,
        durationMin: dto.durationMin,
        joinCode: await this.uniqueCode(),
      },
    });
    this.audit.log('class.create', { actorId: actor.id, entityType: 'class', entityId: c.id, ip });
    return { id: c.id, joinCode: c.joinCode };
  }

  async update(actor: RequestUser, id: string, dto: ClassDto) {
    await this.ownClass(actor, id);
    await this.db.class.update({
      where: { id },
      data: {
        name: dto.name,
        level: dto.level ?? null,
        description: dto.description ?? null,
        meetingUrl: dto.meetingUrl ?? null,
        scheduleDays: [...new Set(dto.scheduleDays)],
        scheduleTime: dto.scheduleTime ?? null,
        durationMin: dto.durationMin,
      },
    });
    return { id };
  }

  async setArchived(actor: RequestUser, id: string, archived: boolean) {
    await this.ownClass(actor, id);
    await this.db.class.update({ where: { id }, data: { archived } });
    return { archived };
  }

  async regenerateCode(actor: RequestUser, id: string) {
    await this.ownClass(actor, id);
    const joinCode = await this.uniqueCode();
    await this.db.class.update({ where: { id }, data: { joinCode } });
    return { joinCode };
  }

  async removeMember(actor: RequestUser, id: string, userId: string, ip?: string) {
    await this.ownClass(actor, id);
    await this.db.classMember.deleteMany({ where: { classId: id, userId } });
    this.audit.log('class.member.remove', { actorId: actor.id, entityType: 'class', entityId: id, ip, metadata: { userId } });
  }

  async detail(actor: RequestUser, id: string, now = new Date()): Promise<ClassDetail> {
    await this.ownClass(actor, id);
    const c = await this.db.class.findUniqueOrThrow({
      where: { id },
      include: {
        ...this.summaryInclude,
        members: { orderBy: { joinedAt: 'asc' }, include: { user: { select: { id: true, email: true, profile: { select: { fullName: true, currentLevel: true } } } } } },
      },
    });
    const userIds = c.members.map((m) => m.userId);
    const today = toLocalIsoDate(now, TZ);
    const since30 = new Date(addDays(today, -29));
    const [assignments, xp, lessons, last, att, dates] = await Promise.all([
      this.db.assignment.findMany({ where: { classId: id }, orderBy: { createdAt: 'desc' } }),
      this.db.xpEvent.groupBy({ by: ['userId'], where: { userId: { in: userIds }, createdAt: { gte: new Date(`${weekStartOf(today)}T00:00:00+05:00`) } }, _sum: { amount: true } }),
      this.db.lessonProgress.groupBy({ by: ['userId'], where: { userId: { in: userIds }, completedAt: { not: null } }, _count: { _all: true } }),
      this.db.dailyActivity.groupBy({ by: ['userId'], where: { userId: { in: userIds }, OR: [{ minutes: { gt: 0 } }, { xp: { gt: 0 } }] }, _max: { date: true } }),
      this.db.attendance.groupBy({ by: ['userId', 'present'], where: { classId: id, date: { gte: since30 } }, _count: { _all: true } }),
      this.db.attendance.findMany({ where: { classId: id, date: { gte: since30 } }, distinct: ['date'], select: { date: true }, orderBy: { date: 'desc' } }),
    ]);
    const xpBy = new Map(xp.map((x) => [x.userId, x._sum.amount ?? 0]));
    const lessonsBy = new Map(lessons.map((x) => [x.userId, x._count._all]));
    const lastBy = new Map(last.map((x) => [x.userId, x._max.date]));
    const attBy = new Map<string, { p: number; t: number }>();
    for (const a of att) {
      const e = attBy.get(a.userId) ?? { p: 0, t: 0 };
      e.t += a._count._all;
      if (a.present) e.p += a._count._all;
      attBy.set(a.userId, e);
    }
    const members: ClassMemberRow[] = c.members.map((m) => {
      const a = attBy.get(m.userId);
      return {
        userId: m.userId,
        fullName: m.user.profile?.fullName ?? '',
        email: m.user.email,
        level: m.user.profile?.currentLevel ?? null,
        joinedAt: m.joinedAt.toISOString(),
        xpWeek: xpBy.get(m.userId) ?? 0,
        lessonsCompleted: lessonsBy.get(m.userId) ?? 0,
        lastActive: lastBy.get(m.userId)?.toISOString().slice(0, 10) ?? null,
        attendancePct: a?.t ? Math.round((a.p / a.t) * 100) : null,
      };
    });
    return {
      ...this.summary(c),
      members,
      assignments: await this.assignmentRows(assignments, userIds),
      attendanceDates: dates.map((d) => d.date.toISOString().slice(0, 10)),
    };
  }

  private async assignmentRows(assignments: { id: string; title: string; description: string | null; target: unknown; dueAt: Date | null; createdAt: Date }[], userIds: string[]): Promise<AssignmentRow[]> {
    const [status, titles] = await Promise.all([this.statuses(assignments, userIds), this.lessonTitles(assignments)]);
    return assignments.map((a) => {
      const t = this.target(a.target);
      const st = userIds.map((u) => status(a, u).status);
      return {
        id: a.id,
        title: a.title,
        description: a.description,
        type: t.type,
        lesson: t.type === 'lesson' ? { id: t.id, title: titles.get(t.id) ?? '—' } : null,
        dueAt: a.dueAt?.toISOString() ?? null,
        createdAt: a.createdAt.toISOString(),
        done: st.filter((s) => s === 'done' || s === 'reviewed').length,
        toReview: st.filter((s) => s === 'submitted').length,
        total: userIds.length,
      };
    });
  }

  /* ------------------------------ mentor: attendance ------------------------------ */

  async attendanceSheet(actor: RequestUser, id: string, date: string): Promise<AttendanceSheet> {
    await this.ownClass(actor, id);
    const [members, marks] = await Promise.all([
      this.db.classMember.findMany({ where: { classId: id }, orderBy: { joinedAt: 'asc' }, include: { user: { select: { email: true, profile: { select: { fullName: true } } } } } }),
      this.db.attendance.findMany({ where: { classId: id, date: new Date(date) } }),
    ]);
    const m = new Map(marks.map((x) => [x.userId, x]));
    return {
      date,
      marks: members.map((x) => ({ userId: x.userId, fullName: x.user.profile?.fullName || x.user.email, present: m.get(x.userId)?.present ?? null, note: m.get(x.userId)?.note ?? null })),
    };
  }

  async saveAttendance(actor: RequestUser, id: string, dto: AttendanceDto, now = new Date()) {
    await this.ownClass(actor, id);
    if (dto.date > toLocalIsoDate(now, TZ)) throw new BadRequestException({ message: 'Future date', code: 'attendance.future' });
    const members = new Set((await this.db.classMember.findMany({ where: { classId: id }, select: { userId: true } })).map((m) => m.userId));
    const marks = dto.marks.filter((m) => members.has(m.userId));
    const date = new Date(dto.date);
    await this.db.$transaction(
      marks.map((m) =>
        this.db.attendance.upsert({
          where: { classId_userId_date: { classId: id, userId: m.userId, date } },
          update: { present: m.present, note: m.note ?? null },
          create: { classId: id, userId: m.userId, date, present: m.present, note: m.note ?? null },
        }),
      ),
    );
    return { saved: marks.length };
  }

  /* ------------------------------ mentor: assignments ------------------------------ */

  async lessonsForPicker() {
    const rows = await this.db.lesson.findMany({
      where: { status: 'PUBLISHED', unit: { status: 'PUBLISHED', course: { status: 'PUBLISHED' } } },
      orderBy: [{ unit: { course: { level: { sortOrder: 'asc' } } } }, { unit: { number: 'asc' } }, { sortOrder: 'asc' }],
      select: { id: true, title: true, unit: { select: { number: true, course: { select: { level: { select: { code: true } } } } } } },
    });
    return rows.map((r) => ({ id: r.id, title: r.title, level: r.unit.course.level.code, unit: r.unit.number }));
  }

  async createAssignment(actor: RequestUser, classId: string, dto: AssignmentDto, ip?: string) {
    const c = await this.ownClass(actor, classId);
    let target: Target = { type: 'text' };
    if (dto.type === 'lesson') {
      if (!dto.lessonId) throw new BadRequestException({ message: 'Choose a lesson', code: 'assignment.lesson' });
      const l = await this.db.lesson.findFirst({ where: { id: dto.lessonId, status: 'PUBLISHED' }, select: { id: true } });
      if (!l) throw new BadRequestException({ message: 'Lesson not found', code: 'assignment.lesson' });
      target = { type: 'lesson', id: l.id };
    }
    const a = await this.db.assignment.create({
      data: { classId, createdById: actor.id, title: dto.title, description: dto.description ?? null, target, dueAt: dto.dueAt ? new Date(dto.dueAt) : null },
    });
    const members = await this.db.classMember.findMany({ where: { classId }, select: { userId: true } });
    await this.notify(members.map((m) => m.userId), 'ASSIGNMENT', `${c.name}: ${dto.title}`, dto.description?.slice(0, 300) || dto.title, '/groups');
    void this.telegram.postToClass(classId, this.telegram.newAssignmentText(c.name, dto.title, dto.description ?? null, a.dueAt));
    this.audit.log('assignment.create', { actorId: actor.id, entityType: 'assignment', entityId: a.id, ip, metadata: { classId } });
    return { id: a.id };
  }

  async assignment(actor: RequestUser, id: string): Promise<AssignmentDetail> {
    const a = await this.ownAssignment(actor, id);
    const members = await this.db.classMember.findMany({
      where: { classId: a.classId },
      orderBy: { joinedAt: 'asc' },
      include: { user: { select: { email: true, profile: { select: { fullName: true } } } } },
    });
    const userIds = members.map((m) => m.userId);
    const [row] = await this.assignmentRows([a], userIds);
    const status = await this.statuses([a], userIds);
    return {
      ...row!,
      classId: a.classId,
      submissions: members.map((m) => ({ userId: m.userId, fullName: m.user.profile?.fullName ?? '', email: m.user.email, ...status(a, m.userId) })),
    };
  }

  async deleteAssignment(actor: RequestUser, id: string, ip?: string) {
    await this.ownAssignment(actor, id);
    await this.db.assignment.delete({ where: { id } });
    this.audit.log('assignment.delete', { actorId: actor.id, entityType: 'assignment', entityId: id, ip });
  }

  async grade(actor: RequestUser, id: string, userId: string, dto: GradeDto) {
    const a = await this.ownAssignment(actor, id);
    if (this.target(a.target).type !== 'text') throw new BadRequestException({ message: 'Lesson assignments are scored automatically', code: 'assignment.autoScored' });
    const s = await this.db.assignmentSubmission.findUnique({ where: { assignmentId_userId: { assignmentId: id, userId } } });
    if (!s?.submittedAt) throw new BadRequestException({ message: 'Nothing submitted yet', code: 'assignment.notSubmitted' });
    await this.db.assignmentSubmission.update({
      where: { assignmentId_userId: { assignmentId: id, userId } },
      data: { score: dto.score, teacherNote: dto.note ?? null, reviewedAt: new Date(), completedAt: s.completedAt ?? new Date() },
    });
    await this.notify([userId], 'FEEDBACK', a.title, `${dto.score}/100${dto.note ? ` · ${dto.note.slice(0, 200)}` : ''}`, '/groups');
    return { score: dto.score };
  }

  /* ------------------------------ learner ------------------------------ */

  async join(user: RequestUser, code: string) {
    const c = await this.db.class.findUnique({ where: { joinCode: code }, select: { id: true, name: true, archived: true, teacherId: true } });
    if (!c || c.archived) throw new NotFoundException({ message: 'No group with this code', code: 'class.badCode' });
    if (c.teacherId === user.id) throw new BadRequestException({ message: 'You teach this group', code: 'class.ownClass' });
    await this.db.classMember.upsert({ where: { classId_userId: { classId: c.id, userId: user.id } }, update: {}, create: { classId: c.id, userId: user.id } });
    return { id: c.id, name: c.name };
  }

  async leave(user: RequestUser, classId: string) {
    await this.db.classMember.deleteMany({ where: { classId, userId: user.id } });
  }

  async mine(user: RequestUser): Promise<MyClass[]> {
    const rows = await this.db.class.findMany({
      where: { archived: false, members: { some: { userId: user.id } } },
      orderBy: { createdAt: 'asc' },
      include: { teacher: { select: { email: true, profile: { select: { fullName: true } } } }, assignments: { orderBy: { createdAt: 'desc' } } },
    });
    const all = rows.flatMap((r) => r.assignments);
    const [status, titles, att] = await Promise.all([
      this.statuses(all, [user.id]),
      this.lessonTitles(all),
      this.db.attendance.groupBy({ by: ['classId', 'present'], where: { userId: user.id, classId: { in: rows.map((r) => r.id) } }, _count: { _all: true } }),
    ]);
    return rows.map((c) => {
      const mine = att.filter((a) => a.classId === c.id);
      return {
        id: c.id,
        name: c.name,
        level: c.level,
        description: c.description,
        meetingUrl: c.meetingUrl,
        scheduleDays: [...c.scheduleDays].sort(),
        scheduleTime: c.scheduleTime,
        durationMin: c.durationMin,
        teacher: c.teacher.profile?.fullName || c.teacher.email,
        attendance: { present: mine.filter((a) => a.present).reduce((s, a) => s + a._count._all, 0), total: mine.reduce((s, a) => s + a._count._all, 0) },
        assignments: c.assignments.map((a) => {
          const t = this.target(a.target);
          const s = status(a, user.id);
          return {
            id: a.id,
            title: a.title,
            description: a.description,
            type: t.type,
            lesson: t.type === 'lesson' ? { id: t.id, title: titles.get(t.id) ?? '—' } : null,
            dueAt: a.dueAt?.toISOString() ?? null,
            status: s.status,
            answer: s.answer,
            score: s.score,
            note: s.note,
          };
        }),
      };
    });
  }

  async submit(user: RequestUser, assignmentId: string, answer: string) {
    const a = await this.db.assignment.findUnique({ where: { id: assignmentId }, include: { class: { select: { archived: true } } } });
    if (!a) throw new NotFoundException({ message: 'Assignment not found', code: 'assignment.notFound' });
    const member = await this.db.classMember.findUnique({ where: { classId_userId: { classId: a.classId, userId: user.id } } });
    if (!member || a.class.archived) throw new ForbiddenException({ message: 'Not in this group', code: 'class.notMember' });
    if (this.target(a.target).type !== 'text') throw new BadRequestException({ message: 'Complete the lesson instead', code: 'assignment.autoScored' });
    const existing = await this.db.assignmentSubmission.findUnique({ where: { assignmentId_userId: { assignmentId, userId: user.id } } });
    if (existing?.reviewedAt) throw new ConflictException({ message: 'Already reviewed', code: 'assignment.reviewed' });
    await this.db.assignmentSubmission.upsert({
      where: { assignmentId_userId: { assignmentId, userId: user.id } },
      update: { answer, submittedAt: new Date() },
      create: { assignmentId, userId: user.id, answer, submittedAt: new Date() },
    });
    return { status: 'submitted' as const };
  }
}
