import { InvalidMeetingTransitionError } from './errors';

export const MEETING_STATUSES = [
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

export type MeetingStatus = (typeof MEETING_STATUSES)[number];

export const TERMINAL_MEETING_STATUSES = [
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
  'REJECTED',
  'NO_SHOW',
] as const satisfies readonly MeetingStatus[];

export type TerminalMeetingStatus = (typeof TERMINAL_MEETING_STATUSES)[number];

/**
 * Server-side meeting state machine.
 *
 * Main flow: REQUESTED -> ACCEPTED -> PAYMENT_PENDING (if applicable) -> CONFIRMED -> LIVE -> COMPLETED
 * ACCEPTED -> CONFIRMED is allowed directly when no platform payment is required (the payment
 * trigger is an open product decision, so the state machine treats payment as optional).
 * Side exits: CANCELLED, EXPIRED, REJECTED, NO_SHOW.
 */
const MEETING_TRANSITIONS: Record<MeetingStatus, readonly MeetingStatus[]> = {
  REQUESTED: ['ACCEPTED', 'REJECTED', 'CANCELLED', 'EXPIRED'],
  ACCEPTED: ['PAYMENT_PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED'],
  PAYMENT_PENDING: ['CONFIRMED', 'CANCELLED', 'EXPIRED'],
  CONFIRMED: ['LIVE', 'CANCELLED', 'NO_SHOW', 'EXPIRED'],
  LIVE: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
  REJECTED: [],
  NO_SHOW: [],
};

export function isMeetingStatus(value: unknown): value is MeetingStatus {
  return typeof value === 'string' && (MEETING_STATUSES as readonly string[]).includes(value);
}

export function isTerminalMeetingStatus(status: MeetingStatus): boolean {
  return (TERMINAL_MEETING_STATUSES as readonly MeetingStatus[]).includes(status);
}

export function allowedMeetingTransitions(from: MeetingStatus): readonly MeetingStatus[] {
  return MEETING_TRANSITIONS[from];
}

export function canTransitionMeeting(from: MeetingStatus, to: MeetingStatus): boolean {
  return MEETING_TRANSITIONS[from].includes(to);
}

export function assertMeetingTransition(from: MeetingStatus, to: MeetingStatus): void {
  if (!canTransitionMeeting(from, to)) {
    throw new InvalidMeetingTransitionError(from, to);
  }
}

export interface MeetingStateMachine {
  readonly status: MeetingStatus;
  canTransition(to: MeetingStatus): boolean;
  transition(to: MeetingStatus): MeetingStatus;
  allowedTransitions(): readonly MeetingStatus[];
  isTerminal(): boolean;
}

export function createMeetingStateMachine(
  initial: MeetingStatus = 'REQUESTED',
): MeetingStateMachine {
  let current: MeetingStatus = initial;

  return {
    get status() {
      return current;
    },
    canTransition(to) {
      return canTransitionMeeting(current, to);
    },
    transition(to) {
      assertMeetingTransition(current, to);
      current = to;
      return current;
    },
    allowedTransitions() {
      return allowedMeetingTransitions(current);
    },
    isTerminal() {
      return isTerminalMeetingStatus(current);
    },
  };
}
