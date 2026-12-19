import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { PrismaClient } from '@cm/database';
import { passwordSchema } from '@cm/validation';
import { PASSWORD_HASH_ROUNDS } from '../common/utils/crypto';

async function main(): Promise<void> {
  const rootEnv = resolve(process.cwd(), '../../.env');
  dotenv.config({ path: existsSync(rootEnv) ? rootEnv : resolve(process.cwd(), '.env') });

  const [emailArg, passwordArg, fullNameArg] = process.argv.slice(2);
  if (!emailArg || !passwordArg) {
    console.error('Usage: pnpm --filter @cm/api create-admin <email> <password> [fullName]');
    process.exit(1);
  }

  const email = emailArg.trim().toLowerCase();
  const passwordCheck = passwordSchema.safeParse(passwordArg);
  if (!passwordCheck.success) {
    console.error(passwordCheck.error.issues.map((i) => i.message).join('; '));
    process.exit(1);
  }

  const fullName = fullNameArg?.trim() || 'Platform Admin';
  const passwordHash = await bcrypt.hash(passwordArg, PASSWORD_HASH_ROUNDS);
  const prisma = new PrismaClient();

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      await prisma.userRole.upsert({
        where: { userId_role: { userId: existing.id, role: 'ADMIN' } },
        update: {},
        create: { userId: existing.id, role: 'ADMIN' },
      });
      console.log(`Granted ADMIN role to existing user ${email}`);
      return;
    }

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        profile: { create: { fullName } },
        roles: { create: [{ role: 'ADMIN' }] },
        settings: { create: {} },
      },
    });
    console.log(`Created admin user ${user.email} (${user.id})`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
