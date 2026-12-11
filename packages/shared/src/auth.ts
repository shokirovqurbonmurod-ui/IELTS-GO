import { z } from 'zod';
import { LOCALES } from './constants';

/**
 * Password policy: 8–128 chars, at least one letter and one digit.
 * (Length beats complexity; we cap length to keep hashing cost bounded.)
 */
export const passwordSchema = z
  .string()
  .min(8, 'password.min')
  .max(128, 'password.max')
  .regex(/[A-Za-zЀ-ӿ]/, 'password.letter')
  .regex(/\d/, 'password.digit');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'email.max')
  .pipe(z.email('email.invalid'));

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'fullName.min').max(100, 'fullName.max'),
  email: emailSchema,
  password: passwordSchema,
  locale: z.enum(LOCALES).default('uz'),
});
export type RegisterInput = z.input<typeof registerSchema>;
export type RegisterDto = z.output<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'password.required').max(128, 'password.max'),
});
export type LoginDto = z.output<typeof loginSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(20).max(512),
});
export type RefreshDto = z.output<typeof refreshSchema>;

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  locale: string;
}

export interface AuthTokens {
  accessToken: string;
  /** Seconds until the access token expires. */
  accessTokenExpiresIn: number;
  refreshToken: string;
  /** ISO date when the refresh token expires. */
  refreshTokenExpiresAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
}
