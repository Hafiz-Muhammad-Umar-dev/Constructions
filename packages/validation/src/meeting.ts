import { z } from 'zod';
import { idSchema } from './common';

const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

export const MEETING_STATUS_VALUES = [
  'REQUESTED',
  'ACCEPTED',
  'PAYMENT_PENDING',
  'CONFIRMED',
  'LIVE',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
  'REJECTED',
  'NO_SHOW',
] as const;

export const MEETING_PARTICIPANT_ROLES = ['CUSTOMER', 'PROVIDER'] as const;

export const MEETING_SLOT_STATUSES = ['PROPOSED', 'CONFIRMED', 'DECLINED', 'CANCELLED'] as const;

const meetingSlotInputSchema = z
  .object({
    startAt: z.coerce.date(),
    endAt: z.coerce.date(),
  })
  .strict()
  .superRefine((slot, ctx) => {
    if (slot.endAt.getTime() <= slot.startAt.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endAt'],
        message: 'Slot end time must be after start time',
      });
    }
  });

export const createMeetingSchema = z
  .object({
    providerProfileId: idSchema,
    title: z.string().trim().min(3).max(160).optional(),
    scheduledStartAt: z.coerce.date().nullable().optional(),
    scheduledEndAt: z.coerce.date().nullable().optional(),
    slots: z.array(meetingSlotInputSchema).max(5).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const { scheduledStartAt, scheduledEndAt } = data;
    if ((scheduledStartAt && !scheduledEndAt) || (!scheduledStartAt && scheduledEndAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledEndAt'],
        message: 'Both start and end time are required',
      });
    }
    if (
      scheduledStartAt &&
      scheduledEndAt &&
      scheduledEndAt.getTime() <= scheduledStartAt.getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledEndAt'],
        message: 'End time must be after start time',
      });
    }
  });

export const meetingReasonSchema = z
  .object({
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict()
  .default({});

export const confirmMeetingSchema = z
  .object({
    slotId: z.preprocess(emptyToUndefined, idSchema.optional()),
    scheduledStartAt: z.coerce.date().optional(),
    scheduledEndAt: z.coerce.date().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const { scheduledStartAt, scheduledEndAt } = data;
    if ((scheduledStartAt && !scheduledEndAt) || (!scheduledStartAt && scheduledEndAt)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledEndAt'],
        message: 'Both start and end time are required',
      });
    }
    if (
      scheduledStartAt &&
      scheduledEndAt &&
      scheduledEndAt.getTime() <= scheduledStartAt.getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledEndAt'],
        message: 'End time must be after start time',
      });
    }
  })
  .default({});

export const addMeetingSlotsSchema = z
  .object({
    slots: z.array(meetingSlotInputSchema).min(1).max(5),
  })
  .strict();

export const meetingListQuerySchema = z
  .object({
    status: z.preprocess(emptyToUndefined, z.enum(MEETING_STATUS_VALUES).optional()),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type CreateMeetingInput = z.infer<typeof createMeetingSchema>;
export type MeetingReasonInput = z.infer<typeof meetingReasonSchema>;
export type ConfirmMeetingInput = z.infer<typeof confirmMeetingSchema>;
export type AddMeetingSlotsInput = z.infer<typeof addMeetingSlotsSchema>;
export type MeetingListQueryInput = z.infer<typeof meetingListQuerySchema>;
