import type { RoleName } from './constants';

/** Permission keys. RBAC: roles → permissions; guards check permissions, not role names. */
export const PERMISSIONS = {
  // learning (students)
  LEARN: 'learning.access',
  AI_USE: 'ai.use',
  // teaching
  CLASS_MANAGE: 'class.manage',
  ASSIGNMENT_MANAGE: 'assignment.manage',
  FEEDBACK_REVIEW: 'feedback.review',
  STUDENT_PROGRESS_VIEW: 'student.progress.view',
  // content (CMS)
  CONTENT_EDIT: 'content.edit',
  CONTENT_PUBLISH: 'content.publish',
  BOOK_LICENSE_MANAGE: 'book.license.manage',
  QUESTION_BANK_MANAGE: 'question_bank.manage',
  // administration
  USER_MANAGE: 'user.manage',
  ROLE_MANAGE: 'role.manage',
  AI_SETTINGS_MANAGE: 'ai.settings.manage',
  BILLING_MANAGE: 'billing.manage',
  ANALYTICS_VIEW: 'analytics.view',
  AUDIT_VIEW: 'audit.view',
  SETTINGS_MANAGE: 'settings.manage',
} as const;
export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const P = PERMISSIONS;
const STUDENT: PermissionKey[] = [P.LEARN, P.AI_USE];
const TEACHER: PermissionKey[] = [
  ...STUDENT,
  P.CLASS_MANAGE,
  P.ASSIGNMENT_MANAGE,
  P.FEEDBACK_REVIEW,
  P.STUDENT_PROGRESS_VIEW,
];
const ADMIN: PermissionKey[] = [
  ...TEACHER,
  P.CONTENT_EDIT,
  P.CONTENT_PUBLISH,
  P.BOOK_LICENSE_MANAGE,
  P.QUESTION_BANK_MANAGE,
  P.USER_MANAGE,
  P.ANALYTICS_VIEW,
  P.AUDIT_VIEW,
  P.AI_SETTINGS_MANAGE,
];

export const ROLE_PERMISSIONS: Record<RoleName, PermissionKey[]> = {
  STUDENT,
  TEACHER,
  ADMIN,
  SUPER_ADMIN: Object.values(P),
};
