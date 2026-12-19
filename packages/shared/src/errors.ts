import type { MeetingStatus } from './meeting';

export class InvalidMeetingTransitionError extends Error {
  readonly from: MeetingStatus;
  readonly to: MeetingStatus;

  constructor(from: MeetingStatus, to: MeetingStatus) {
    super(`Invalid meeting status transition: ${from} -> ${to}`);
    this.name = 'InvalidMeetingTransitionError';
    this.from = from;
    this.to = to;
  }
}
