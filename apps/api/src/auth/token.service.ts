import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthTokens } from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { env } from '../config/env.js';

export interface AccessPayload {
  sub: string;
  email: string;
  roles: string[];
  perms: string[];
}

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

/**
 * Token strategy
 *  - Access token: short-lived JWT (15 min), stateless, sent as Bearer.
 *  - Refresh token: opaque random 256-bit string, stored only as SHA-256 hash,
 *    rotated on every refresh. Reusing an already-rotated token = theft signal →
 *    the whole token family is revoked (user must log in again on that device).
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async issue(
    user: { id: string; email: string; roles: string[]; perms: string[] },
    meta: { userAgent?: string; ip?: string },
    familyId: string = randomUUID(),
  ): Promise<AuthTokens & { refreshTokenId: string }> {
    const { JWT_ACCESS_TTL_SECONDS, REFRESH_TOKEN_TTL_DAYS } = env();
    const payload: AccessPayload = { sub: user.id, email: user.email, roles: user.roles, perms: user.perms };
    const accessToken = await this.jwt.signAsync(payload, { expiresIn: JWT_ACCESS_TTL_SECONDS });

    const refreshToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 86_400_000);
    const row = await this.prisma.client.refreshToken.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256(refreshToken),
        expiresAt,
        userAgent: meta.userAgent?.slice(0, 512),
        ipAddress: meta.ip?.slice(0, 64),
      },
    });
    return {
      accessToken,
      accessTokenExpiresIn: JWT_ACCESS_TTL_SECONDS,
      refreshToken,
      refreshTokenExpiresAt: expiresAt.toISOString(),
      refreshTokenId: row.id,
    };
  }

  /** Validates and consumes a refresh token. Returns the owning user id + family to continue. */
  async consume(refreshToken: string): Promise<{ userId: string; familyId: string; tokenId: string }> {
    const row = await this.prisma.client.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) } });
    if (!row) throw new UnauthorizedException('Invalid refresh token');

    if (row.revokedAt) {
      // Reuse detected → revoke the entire family.
      await this.prisma.client.refreshToken.updateMany({
        where: { familyId: row.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token reuse detected');
    }
    if (row.expiresAt < new Date()) throw new UnauthorizedException('Refresh token expired');

    // Atomic revoke: if two requests race with the same token, only one wins.
    const { count } = await this.prisma.client.refreshToken.updateMany({
      where: { id: row.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count === 0) throw new UnauthorizedException('Refresh token already used');
    return { userId: row.userId, familyId: row.familyId, tokenId: row.id };
  }

  async linkReplacement(oldId: string, newId: string) {
    await this.prisma.client.refreshToken.update({ where: { id: oldId }, data: { replacedById: newId } });
  }

  async revoke(refreshToken: string) {
    await this.prisma.client.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userId: string) {
    await this.prisma.client.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }
}
