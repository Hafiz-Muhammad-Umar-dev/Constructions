import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { __cmPrisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.__cmPrisma ??
  new PrismaClient({
    log: process.env.PRISMA_LOG === 'true' ? ['query', 'warn', 'error'] : ['warn', 'error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__cmPrisma = prisma;
}

export function createPrismaClient(): PrismaClient {
  return new PrismaClient();
}

export * from '@prisma/client';
