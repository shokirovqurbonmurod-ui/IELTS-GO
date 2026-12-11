import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  constructor(private readonly prisma: PrismaService) {}

  /** Fire-and-forget: an audit write must never break the user's request. */
  log(action: string, opts: { actorId?: string | null; entityType?: string; entityId?: string; ip?: string; metadata?: Record<string, unknown> } = {}) {
    this.prisma.client.auditLog
      .create({
        data: {
          action,
          actorId: opts.actorId ?? null,
          entityType: opts.entityType,
          entityId: opts.entityId,
          ipAddress: opts.ip,
          metadata: opts.metadata as object | undefined,
        },
      })
      .catch((e: unknown) => this.logger.error(`audit write failed: ${String(e)}`));
  }
}
