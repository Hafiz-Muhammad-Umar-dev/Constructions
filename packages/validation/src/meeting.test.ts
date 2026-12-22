import { describe, expect, it } from 'vitest';
import {
  addMeetingSlotsSchema,
  confirmMeetingSchema,
  createMeetingSchema,
  meetingListQuerySchema,
  meetingReasonSchema,
} from './index';

const start = '2027-01-10T10:00:00.000Z';
const end = '2027-01-10T10:30:00.000Z';

describe('meeting schemas', () => {
  it('validates meeting creation with optional schedule and slots', () => {
    expect(createMeetingSchema.safeParse({ providerProfileId: 'provider-1' }).success).toBe(true);

    const parsed = createMeetingSchema.parse({
      providerProfileId: 'provider-1',
      title: '  Villa walkthrough  ',
      scheduledStartAt: start,
      scheduledEndAt: end,
      slots: [{ startAt: start, endAt: end }],
    });
    expect(parsed.title).toBe('Villa walkthrough');
    expect(parsed.scheduledStartAt).toBeInstanceOf(Date);
    expect(parsed.slots?.[0]?.endAt).toBeInstanceOf(Date);
  });

  it('rejects incomplete or inverted meeting schedules', () => {
    expect(
      createMeetingSchema.safeParse({ providerProfileId: 'provider-1', scheduledStartAt: start })
        .success,
    ).toBe(false);
    expect(
      createMeetingSchema.safeParse({
        providerProfileId: 'provider-1',
        scheduledStartAt: end,
        scheduledEndAt: start,
      }).success,
    ).toBe(false);
    expect(
      createMeetingSchema.safeParse({
        providerProfileId: 'provider-1',
        slots: [{ startAt: end, endAt: start }],
      }).success,
    ).toBe(false);
    expect(
      createMeetingSchema.safeParse({ providerProfileId: 'provider-1', extra: true }).success,
    ).toBe(false);
  });

  it('defaults confirm and reason payloads when omitted', () => {
    expect(confirmMeetingSchema.parse(undefined)).toEqual({});
    expect(meetingReasonSchema.parse(undefined)).toEqual({});

    const parsed = confirmMeetingSchema.parse({
      slotId: 'slot-1',
      scheduledStartAt: start,
      scheduledEndAt: end,
    });
    expect(parsed.slotId).toBe('slot-1');
    expect(
      confirmMeetingSchema.safeParse({
        scheduledStartAt: start,
      }).success,
    ).toBe(false);
  });

  it('requires at least one valid slot and validates list filters', () => {
    expect(addMeetingSlotsSchema.safeParse({ slots: [] }).success).toBe(false);
    expect(
      addMeetingSlotsSchema.safeParse({ slots: [{ startAt: start, endAt: end }] }).success,
    ).toBe(true);

    expect(meetingListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(meetingListQuerySchema.parse({ status: 'CONFIRMED', page: '2' })).toEqual({
      status: 'CONFIRMED',
      page: 2,
      pageSize: 20,
    });
    expect(meetingListQuerySchema.safeParse({ status: 'DONE' }).success).toBe(false);
  });
});
