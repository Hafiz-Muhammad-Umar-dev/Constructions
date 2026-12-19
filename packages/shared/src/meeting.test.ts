import { describe, expect, it } from 'vitest';
import {
  MEETING_STATUSES,
  TERMINAL_MEETING_STATUSES,
  allowedMeetingTransitions,
  assertMeetingTransition,
  canTransitionMeeting,
  createMeetingStateMachine,
  isMeetingStatus,
  isTerminalMeetingStatus,
} from './meeting';
import { InvalidMeetingTransitionError } from './errors';

describe('meeting state machine', () => {
  it('allows the happy path with optional payment step', () => {
    const sm = createMeetingStateMachine();
    expect(sm.status).toBe('REQUESTED');

    sm.transition('ACCEPTED');
    expect(sm.canTransition('PAYMENT_PENDING')).toBe(true);
    expect(sm.canTransition('CONFIRMED')).toBe(true);

    sm.transition('PAYMENT_PENDING');
    sm.transition('CONFIRMED');
    sm.transition('LIVE');
    sm.transition('COMPLETED');
    expect(sm.isTerminal()).toBe(true);
  });

  it('skips payment when not applicable', () => {
    const sm = createMeetingStateMachine('ACCEPTED');
    expect(canTransitionMeeting('ACCEPTED', 'CONFIRMED')).toBe(true);
    sm.transition('CONFIRMED');
    expect(sm.status).toBe('CONFIRMED');
  });

  it('rejects invalid transitions and throws a typed error', () => {
    expect(canTransitionMeeting('REQUESTED', 'COMPLETED')).toBe(false);
    expect(() => assertMeetingTransition('REQUESTED', 'LIVE')).toThrow(
      InvalidMeetingTransitionError,
    );

    const sm = createMeetingStateMachine();
    expect(() => sm.transition('COMPLETED')).toThrow(InvalidMeetingTransitionError);
    expect(sm.status).toBe('REQUESTED');
  });

  it('treats all terminal states as absorbing', () => {
    for (const status of TERMINAL_MEETING_STATUSES) {
      expect(isTerminalMeetingStatus(status)).toBe(true);
      expect(allowedMeetingTransitions(status)).toHaveLength(0);
      for (const target of MEETING_STATUSES) {
        expect(canTransitionMeeting(status, target)).toBe(false);
      }
    }
  });

  it('allows cancellation and no-show from the right states', () => {
    expect(canTransitionMeeting('REQUESTED', 'CANCELLED')).toBe(true);
    expect(canTransitionMeeting('ACCEPTED', 'CANCELLED')).toBe(true);
    expect(canTransitionMeeting('PAYMENT_PENDING', 'CANCELLED')).toBe(true);
    expect(canTransitionMeeting('CONFIRMED', 'CANCELLED')).toBe(true);
    expect(canTransitionMeeting('CONFIRMED', 'NO_SHOW')).toBe(true);
    expect(canTransitionMeeting('LIVE', 'CANCELLED')).toBe(false);
    expect(canTransitionMeeting('REQUESTED', 'NO_SHOW')).toBe(false);
  });

  it('supports expiration and rejection side exits', () => {
    expect(canTransitionMeeting('REQUESTED', 'REJECTED')).toBe(true);
    expect(canTransitionMeeting('REQUESTED', 'EXPIRED')).toBe(true);
    expect(canTransitionMeeting('ACCEPTED', 'EXPIRED')).toBe(true);
    expect(canTransitionMeeting('PAYMENT_PENDING', 'EXPIRED')).toBe(true);
    expect(canTransitionMeeting('CONFIRMED', 'EXPIRED')).toBe(true);
    expect(canTransitionMeeting('ACCEPTED', 'REJECTED')).toBe(false);
  });

  it('validates status strings', () => {
    expect(isMeetingStatus('CONFIRMED')).toBe(true);
    expect(isMeetingStatus('UNKNOWN')).toBe(false);
    expect(isMeetingStatus(null)).toBe(false);
  });

  it('every non-terminal status has at least one outgoing transition', () => {
    for (const status of MEETING_STATUSES) {
      if (!isTerminalMeetingStatus(status)) {
        expect(allowedMeetingTransitions(status).length).toBeGreaterThan(0);
      }
    }
  });
});
