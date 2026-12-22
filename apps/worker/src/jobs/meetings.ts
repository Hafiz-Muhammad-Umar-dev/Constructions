import type { PrismaClient } from '@cm/database';
import { canTransitionMeeting, isMeetingStatus } from '@cm/shared';

const DAY_MS = 24 * 60 * 60 * 1000;

export const MEETING_EXPIRY_DAYS = 7;
export const REMINDER_WINDOW_MINUTES = 30;

export interface SweepResult {
  expired: number;
}

export interface ReminderResult {
  reminded: number;
}

export async function sweepExpiredMeetings(
  prisma: PrismaClient,
  now = new Date(),
  expiryDays = MEETING_EXPIRY_DAYS,
): Promise<SweepResult> {
  const cutoff = new Date(now.getTime() - expiryDays * DAY_MS);
  const candidates = await prisma.meeting.findMany({
    where: {
      status: { in: ['REQUESTED', 'ACCEPTED', 'PAYMENT_PENDING'] },
      createdAt: { lt: cutoff },
    },
    select: {
      id: true,
      status: true,
      participants: { select: { userId: true } },
    },
  });

  let expired = 0;
  for (const meeting of candidates) {
    if (!isMeetingStatus(meeting.status)) continue;
    if (!canTransitionMeeting(meeting.status, 'EXPIRED')) continue;
    const from = meeting.status;
    await prisma.$transaction(async (tx) => {
      await tx.meeting.update({ where: { id: meeting.id }, data: { status: 'EXPIRED' } });
      await tx.meetingEvent.create({
        data: {
          meetingId: meeting.id,
          fromStatus: from,
          toStatus: 'EXPIRED',
          reason: 'AUTO_EXPIRED',
        },
      });
      if (meeting.participants.length > 0) {
        await tx.notification.createMany({
          data: meeting.participants.map((participant) => ({
            userId: participant.userId,
            type: 'MEETING_STATUS',
            title: 'Meeting expired',
            body: 'Your meeting request expired before it was confirmed',
            dataJson: JSON.stringify({ meetingId: meeting.id, status: 'EXPIRED' }),
          })),
        });
      }
    });
    expired += 1;
  }

  return { expired };
}

export async function sendMeetingReminders(
  prisma: PrismaClient,
  now = new Date(),
  windowMinutes = REMINDER_WINDOW_MINUTES,
): Promise<ReminderResult> {
  const windowEnd = new Date(now.getTime() + windowMinutes * 60 * 1000);
  const candidates = await prisma.meeting.findMany({
    where: {
      status: 'CONFIRMED',
      scheduledStartAt: { gte: now, lte: windowEnd },
      events: { none: { reason: 'REMINDER_SENT' } },
    },
    select: {
      id: true,
      scheduledStartAt: true,
      participants: { select: { userId: true, user: { select: { email: true } } } },
    },
  });

  let reminded = 0;
  for (const meeting of candidates) {
    const startAt = meeting.scheduledStartAt;
    if (!startAt) continue;
    const startAtIso = startAt.toISOString();

    await prisma.$transaction(async (tx) => {
      await tx.meetingEvent.create({
        data: {
          meetingId: meeting.id,
          fromStatus: 'CONFIRMED',
          toStatus: null,
          reason: 'REMINDER_SENT',
          metadataJson: JSON.stringify({ scheduledStartAt: startAtIso }),
        },
      });
      if (meeting.participants.length > 0) {
        await tx.notification.createMany({
          data: meeting.participants.map((participant) => ({
            userId: participant.userId,
            type: 'MEETING_REMINDER',
            title: 'Upcoming meeting',
            body: `Your meeting starts at ${startAtIso}`,
            dataJson: JSON.stringify({ meetingId: meeting.id, scheduledStartAt: startAtIso }),
          })),
        });
      }
    });

    for (const participant of meeting.participants) {
      console.log(
        `[worker:email:mock] to=${participant.user.email} subject="Meeting reminder" time=${startAtIso}`,
      );
    }
    reminded += 1;
  }

  return { reminded };
}
