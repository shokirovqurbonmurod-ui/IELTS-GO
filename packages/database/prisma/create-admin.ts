/**
 * Creates (or promotes) the first SUPER_ADMIN. Credentials come only from
 * environment variables — nothing is hard-coded or printed.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='StrongPass123' ADMIN_NAME='Your Name' pnpm admin:create
 */
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import * as argon2 from 'argon2';
import { registerSchema } from '@ea/shared';
import { createPrismaClient } from '../src';

loadEnv({ path: path.resolve(__dirname, '../../../.env') });

async function main() {
  const parsed = registerSchema.safeParse({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    fullName: process.env.ADMIN_NAME ?? 'Super Admin',
  });
  if (!parsed.success) {
    throw new Error(`Invalid ADMIN_* variables: ${parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join(', ')}`);
  }
  const { email, password, fullName } = parsed.data;
  const prisma = createPrismaClient(process.env.DATABASE_URL!);
  try {
    const role = await prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } });
    if (!role) throw new Error('Run the seed first (roles are missing).');
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    const user = await prisma.user.upsert({
      where: { email },
      update: { passwordHash, status: 'ACTIVE' },
      create: {
        email,
        passwordHash,
        emailVerifiedAt: new Date(),
        profile: { create: { fullName, locale: 'uz', onboardedAt: new Date() } },
      },
    });
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      update: {},
      create: { userId: user.id, roleId: role.id },
    });
    await prisma.auditLog.create({ data: { action: 'admin.bootstrap', entityType: 'user', entityId: user.id } });
    console.log(`✔ SUPER_ADMIN ready: ${email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
