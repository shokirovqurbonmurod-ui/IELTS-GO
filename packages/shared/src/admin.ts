import { z } from 'zod';
import { PERMISSIONS, type PermissionKey } from './permissions';

const PERMISSION_KEYS = Object.values(PERMISSIONS) as [PermissionKey, ...PermissionKey[]];

/* ------------------------------ queries ------------------------------ */

export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.string().trim().max(50).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminUsersQuery = z.output<typeof adminUsersQuerySchema>;

export const adminPaymentsQuerySchema = z.object({
  status: z.enum(['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED']).optional(),
  provider: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminPaymentsQuery = z.output<typeof adminPaymentsQuerySchema>;

export const adminAuditQuerySchema = z.object({
  action: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminAuditQuery = z.output<typeof adminAuditQuerySchema>;

export const ADMIN_PAGE_SIZE = 25;

/* ------------------------------ mutations ------------------------------ */

export const setUserStatusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) });
export type SetUserStatusDto = z.output<typeof setUserStatusSchema>;

export const setUserRolesSchema = z.object({ roles: z.array(z.string().trim().min(1).max(50)).min(1, 'role.atLeastOne').max(20) });
export type SetUserRolesDto = z.output<typeof setUserRolesSchema>;

export const ROLE_NAME_RE = /^[A-Z][A-Z0-9_]{2,49}$/;
export const roleSchema = z.object({
  name: z.string().trim().toUpperCase().regex(ROLE_NAME_RE, 'role.badName'),
  description: z.string().trim().max(200).optional().nullable(),
  permissions: z.array(z.enum(PERMISSION_KEYS)).min(1, 'role.noPermissions'),
});
export type RoleDto = z.output<typeof roleSchema>;

/** Privilege rule: an actor may only grant / edit what is inside their own permission set. */
export function withinPermissions(actor: readonly string[], wanted: readonly string[]): boolean {
  return wanted.every((p) => actor.includes(p));
}

/* ------------------------------ responses ------------------------------ */

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminStats {
  users: { total: number; new7d: number; new30d: number; suspended: number };
  activeToday: number;
  active7d: number;
  lessonsCompleted7d: number;
  subscriptions: { plan: string; trialing: number; active: number }[];
  revenueMonthUzs: number;
  revenuePrevMonthUzs: number;
  signups14d: { date: string; count: number }[];
  levels: { level: string | null; count: number }[];
}

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  roles: string[];
  level: string | null;
  plan: string;
  createdAt: string;
  lastLoginAt: string | null;
  xp: number;
}

export interface AdminRole {
  id: string;
  name: string;
  description: string | null;
  system: boolean;
  permissions: PermissionKey[];
  userCount: number;
}

export interface AdminPaymentRow {
  id: string;
  createdAt: string;
  paidAt: string | null;
  email: string;
  fullName: string;
  planKey: string | null;
  months: number | null;
  amountUzs: number;
  discountPct: number;
  provider: string;
  status: 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
}

export interface AdminPaymentsResponse extends Paged<AdminPaymentRow> {
  monthly: { month: string; amountUzs: number; count: number }[];
}

export interface AdminAuditRow {
  id: string;
  createdAt: string;
  action: string;
  actor: string | null;
  entityType: string | null;
  entityId: string | null;
  ip: string | null;
}

/* ------------------------------ analytics ------------------------------ */

export interface ActivityAnalytics {
  days: { date: string; active: number; minutes: number; lessons: number; xp: number }[];
  retention: { cohort: number; week1: number; week2: number };
  avgMinutesPerActive: number;
}

export interface LessonAnalyticsRow {
  id: string;
  course: string;
  level: string;
  unit: number;
  title: string;
  type: string;
  status: string;
  started: number;
  completed: number;
  avgScore: number | null;
}

export interface PlacementAnalytics {
  completed: number;
  last30d: number;
  notTaken: number;
  byLevel: { level: string; count: number }[];
}

export interface GamificationAnalytics {
  xp7d: number;
  coinsIssued30d: number;
  coinsSpent30d: number;
  topWeek: { userId: string; fullName: string; email: string; xp: number }[];
  achievements: { key: string; title: string; earned: number; coinReward: number }[];
  tiers: { tier: string; count: number }[];
}

/* ------------------------------ sessions ------------------------------ */

export interface AdminSessionRow {
  familyId: string;
  userId: string;
  email: string;
  fullName: string;
  userAgent: string | null;
  ip: string | null;
  createdAt: string;
  expiresAt: string;
}

/* ------------------------------ content ------------------------------ */

export const CONTENT_STATUSES = ['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'] as const;
export type ContentStatusKey = (typeof CONTENT_STATUSES)[number];
export const setContentStatusSchema = z.object({ status: z.enum(['DRAFT', 'PUBLISHED']) });
export type SetContentStatusDto = z.output<typeof setContentStatusSchema>;

export interface AdminCourseTree {
  id: string;
  slug: string;
  title: string;
  level: string;
  status: ContentStatusKey;
  isDemo: boolean;
  units: {
    id: string;
    number: number;
    title: string;
    status: ContentStatusKey;
    lessons: { id: string; title: string; type: string; status: ContentStatusKey; exercises: number }[];
  }[];
}

export const adminQuestionsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.string().trim().max(40).optional(),
  skill: z.string().trim().max(20).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminQuestionsQuery = z.output<typeof adminQuestionsQuerySchema>;

export interface AdminQuestionRow {
  id: string;
  type: string;
  prompt: string;
  skill: string;
  level: string | null;
  difficulty: number;
  status: ContentStatusKey;
  tags: string[];
  usedIn: number;
}

/* ------------------------------ subscriptions ------------------------------ */

export const adminSubsQuerySchema = z.object({
  scope: z.enum(['active', 'all']).default('active'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type AdminSubsQuery = z.output<typeof adminSubsQuerySchema>;

export const grantSubscriptionSchema = z.object({
  email: z.email('email.invalid').trim().toLowerCase(),
  plan: z.enum(['BASIC', 'PRO', 'IELTS_PRO']),
  months: z.number().int().min(1).max(24),
  note: z.string().trim().max(200).optional(),
});
export type GrantSubscriptionDto = z.output<typeof grantSubscriptionSchema>;

export interface AdminSubscriptionRow {
  id: string;
  email: string;
  fullName: string;
  plan: string;
  status: string;
  provider: string | null;
  start: string;
  end: string;
  current: boolean;
}

/* ------------------------------ marketing ------------------------------ */

export const segmentSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('all') }),
  z.object({ kind: z.literal('plan'), plan: z.enum(['FREE', 'BASIC', 'PRO', 'IELTS_PRO']) }),
  z.object({ kind: z.literal('level'), level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']) }),
  z.object({ kind: z.literal('inactive'), days: z.union([z.literal(3), z.literal(7), z.literal(14), z.literal(30)]) }),
]);
export type Segment = z.output<typeof segmentSchema>;

export const broadcastSchema = z.object({
  title: z.string().trim().min(3, 'broadcast.title').max(120),
  body: z.string().trim().min(1, 'broadcast.body').max(1000),
  // Internal links only: a path inside the app, never an external URL.
  link: z
    .string()
    .trim()
    .regex(/^\/[a-z0-9\-/?=&]*$/i, 'broadcast.link')
    .max(200)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  segment: segmentSchema,
});
export type BroadcastDto = z.output<typeof broadcastSchema>;

export interface BroadcastHistoryRow {
  id: string;
  createdAt: string;
  actor: string | null;
  title: string;
  segment: Segment;
  count: number;
}

/* ------------------------------ system ------------------------------ */

export interface SystemStatus {
  api: { version: string; env: string; node: string; uptimeSec: number; startedAt: string };
  db: { ok: boolean; latencyMs: number; lastMigration: string | null };
  integrations: { payme: boolean; click: boolean; ai: boolean; telegram: boolean };
  counts: { users: number; courses: number; lessons: number; questions: number; books: number; payments: number; notifications: number; auditLogs: number };
}

/* ------------------------------ user notifications ------------------------------ */

export interface UserNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  createdAt: string;
  read: boolean;
}
/** Small counters shown next to sidebar items. */
export interface NavBadges {
  notifications: number;
  vocabDue: number;
  reviews: number;
  notebookDue: number;
  chatUnread: number;
  /** Open chat reports (moderators only). */
  chatReports: number;
}
export interface NotificationsResponse {
  unread: number;
  items: UserNotification[];
}

/* ---------------- Executive dashboard ---------------- */

export type KpiUnit = 'count' | 'pct' | 'uzs' | 'min' | 'band' | 'usd' | 'hours';
export type KpiSection = 'growth' | 'engagement' | 'learning' | 'revenue' | 'teaching' | 'community' | 'platform';

export interface KpiTile {
  key: string;
  value: number | null;
  unit: KpiUnit;
  /** Same metric for the previous period of equal length (null when not comparable). */
  prev: number | null;
  /** Lower is better (failed payments, pending reviews…): flips the colour of the change. */
  inverse?: boolean;
  /** Admin page with the details. */
  href?: string;
}

export interface KpiAlert {
  key: 'staleReviews' | 'failedPayments' | 'openReports' | 'expiringSubs' | 'inactiveClasses';
  n: number;
  href: string;
  level: 'warning' | 'critical';
}

export interface ExecutiveKpis {
  generatedAt: string;
  sections: { key: KpiSection; tiles: KpiTile[] }[];
  alerts: KpiAlert[];
  /** Last 30 days in Tashkent time, oldest first. */
  daily: { date: string; signups: number; active: number; lessons: number; revenueUzs: number }[];
}
