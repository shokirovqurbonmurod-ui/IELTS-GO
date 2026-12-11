import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import type { AuthResponse, AuthUser, LoginDto, RegisterDto } from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { TokenService } from './token.service.js';

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
// Hash used to keep timing identical when the email does not exist (prevents user enumeration).
const DUMMY_HASH_PROMISE = argon2.hash('timing-equaliser-not-a-real-password', { type: argon2.argon2id });

type Meta = { userAgent?: string; ip?: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly audit: AuditService,
  ) {}

  async register(dto: RegisterDto, meta: Meta): Promise<AuthResponse> {
    const exists = await this.prisma.client.user.findUnique({ where: { email: dto.email }, select: { id: true } });
    if (exists) throw new ConflictException({ message: 'Email already registered', code: 'email.taken' });

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const studentRole = await this.prisma.client.role.findUniqueOrThrow({ where: { name: 'STUDENT' } });

    const user = await this.prisma.client.user.create({
      data: {
        email: dto.email,
        passwordHash,
        profile: { create: { fullName: dto.fullName, locale: dto.locale } },
        roles: { create: [{ roleId: studentRole.id }] },
      },
    });
    this.audit.log('auth.register', { actorId: user.id, ip: meta.ip });
    const { refreshTokenId: _r, ...session } = await this.buildSession(user.id, meta);
    return session;
  }

  async login(dto: LoginDto, meta: Meta): Promise<AuthResponse> {
    const user = await this.prisma.client.user.findUnique({ where: { email: dto.email } });

    if (!user || !user.passwordHash) {
      await argon2.verify(await DUMMY_HASH_PROMISE, dto.password);
      throw new UnauthorizedException({ message: 'Invalid email or password', code: 'auth.invalid' });
    }
    if (user.status !== 'ACTIVE') throw new ForbiddenException({ message: 'Account disabled', code: 'auth.disabled' });
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ForbiddenException({ message: 'Too many attempts. Try again later.', code: 'auth.locked' });
    }

    const ok = await argon2.verify(user.passwordHash, dto.password);
    if (!ok) {
      const failed = user.failedLogins + 1;
      await this.prisma.client.user.update({
        where: { id: user.id },
        data: {
          failedLogins: failed >= MAX_FAILED_LOGINS ? 0 : failed,
          lockedUntil: failed >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
        },
      });
      this.audit.log('auth.login_failed', { actorId: user.id, ip: meta.ip });
      throw new UnauthorizedException({ message: 'Invalid email or password', code: 'auth.invalid' });
    }

    await this.prisma.client.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
    this.audit.log('auth.login', { actorId: user.id, ip: meta.ip });
    const { refreshTokenId: _r, ...session } = await this.buildSession(user.id, meta);
    return session;
  }

  async refresh(refreshToken: string, meta: Meta): Promise<AuthResponse> {
    const { userId, familyId, tokenId } = await this.tokens.consume(refreshToken);
    const session = await this.buildSession(userId, meta, familyId);
    await this.tokens.linkReplacement(tokenId, session.refreshTokenId);
    const { refreshTokenId: _omit, ...rest } = session;
    return rest;
  }

  async logout(refreshToken: string | undefined, userId?: string) {
    if (refreshToken) await this.tokens.revoke(refreshToken);
    if (userId) this.audit.log('auth.logout', { actorId: userId });
  }

  async getAuthUser(userId: string): Promise<AuthUser & { permissions: string[] }> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
      },
    });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException();
    const roles = user.roles.map((r) => r.role.name);
    const permissions = [...new Set(user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key)))];
    return {
      id: user.id,
      email: user.email,
      fullName: user.profile?.fullName ?? '',
      locale: user.profile?.locale ?? 'uz',
      roles,
      permissions,
    };
  }

  private async buildSession(userId: string, meta: Meta, familyId?: string) {
    const user = await this.getAuthUser(userId);
    const tokens = await this.tokens.issue(
      { id: user.id, email: user.email, roles: user.roles, perms: user.permissions },
      meta,
      familyId,
    );
    const { permissions: _p, ...publicUser } = user;
    const { refreshTokenId, ...publicTokens } = tokens;
    return { user: publicUser, tokens: publicTokens, refreshTokenId };
  }
}
