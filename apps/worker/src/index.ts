import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { createPrismaClient } from '@cm/database';
import { sendMeetingReminders, sweepExpiredMeetings } from './jobs/meetings';

for (const candidate of ['.env', '../../.env']) {
  const filePath = resolve(process.cwd(), candidate);
  if (existsSync(filePath)) loadEnv({ path: filePath });
}

const QUEUE_NAME = 'communication-jobs';
const JOB_MEETING_SWEEP = 'meeting-sweep';
const JOB_MEETING_REMINDERS = 'meeting-reminders';

function redactRedisUrl(redisUrl: string): string {
  return redisUrl.replace(/\/\/[^@]*@/, '//***@');
}

async function assertRedisReachable(redisUrl: string): Promise<void> {
  const probe = new IORedis(redisUrl, {
    lazyConnect: true,
    connectTimeout: 4000,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });
  probe.on('error', () => undefined);
  try {
    await probe.connect();
    await probe.ping();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Cannot reach Redis at ${redactRedisUrl(redisUrl)} (${message}). Start Redis or set REDIS_URL to a reachable instance.`,
    );
  } finally {
    probe.disconnect();
  }
}

async function main(): Promise<void> {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.error('[worker] REDIS_URL is not set. Configure REDIS_URL to connect BullMQ.');
    process.exitCode = 1;
    return;
  }

  try {
    await assertRedisReachable(redisUrl);
  } catch (error) {
    console.error(`[worker] ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
    return;
  }

  const prisma = createPrismaClient();
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
  connection.on('error', (error: Error) => {
    console.error(`[worker] redis error: ${error.message}`);
  });

  const queue = new Queue(QUEUE_NAME, { connection });
  await queue.upsertJobScheduler(
    'meeting-sweep-scheduler',
    { every: 5 * 60_000 },
    { name: JOB_MEETING_SWEEP, data: {}, opts: { removeOnComplete: 50, removeOnFail: 50 } },
  );
  await queue.upsertJobScheduler(
    'meeting-reminders-scheduler',
    { every: 60_000 },
    { name: JOB_MEETING_REMINDERS, data: {}, opts: { removeOnComplete: 50, removeOnFail: 50 } },
  );

  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      if (job.name === JOB_MEETING_SWEEP) return sweepExpiredMeetings(prisma);
      if (job.name === JOB_MEETING_REMINDERS) return sendMeetingReminders(prisma);
      return null;
    },
    { connection },
  );
  worker.on('completed', (job, result) => {
    console.log(`[worker] ${job.name} completed`, result);
  });
  worker.on('failed', (job, error) => {
    console.error(`[worker] ${job?.name ?? 'job'} failed: ${error.message}`);
  });

  console.log('[worker] communication worker ready');
  console.log('[worker] scheduled: meeting sweep every 5m, reminders every 1m');

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[worker] ${signal} received, shutting down`);
    await worker.close();
    await queue.close();
    await connection.quit();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void main().catch((error) => {
  console.error('[worker] fatal error:', error);
  process.exit(1);
});
