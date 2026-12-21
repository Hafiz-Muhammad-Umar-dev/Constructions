import type { MeetingStatus } from './meeting';
import type { ProjectStatus } from './portfolio';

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

export class InvalidProjectStatusTransitionError extends Error {
  readonly from: ProjectStatus;
  readonly to: ProjectStatus;

  constructor(from: ProjectStatus, to: ProjectStatus) {
    super(`Invalid project status transition: ${from} -> ${to}`);
    this.name = 'InvalidProjectStatusTransitionError';
    this.from = from;
    this.to = to;
  }
}
