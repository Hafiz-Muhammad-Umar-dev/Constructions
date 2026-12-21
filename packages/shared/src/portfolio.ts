import { InvalidProjectStatusTransitionError } from './errors';

export const PROJECT_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/**
 * Portfolio project lifecycle:
 * - DRAFT can be published or archived.
 * - PUBLISHED can be unpublished back to draft or archived.
 * - ARCHIVED must be restored to DRAFT before it can be published again.
 */
const PROJECT_STATUS_TRANSITIONS: Record<ProjectStatus, readonly ProjectStatus[]> = {
  DRAFT: ['PUBLISHED', 'ARCHIVED'],
  PUBLISHED: ['DRAFT', 'ARCHIVED'],
  ARCHIVED: ['DRAFT'],
};

export function isProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === 'string' && (PROJECT_STATUSES as readonly string[]).includes(value);
}

export function allowedProjectStatusTransitions(from: ProjectStatus): readonly ProjectStatus[] {
  return PROJECT_STATUS_TRANSITIONS[from];
}

export function canTransitionProjectStatus(from: ProjectStatus, to: ProjectStatus): boolean {
  return PROJECT_STATUS_TRANSITIONS[from].includes(to);
}

export function assertProjectStatusTransition(from: ProjectStatus, to: ProjectStatus): void {
  if (!canTransitionProjectStatus(from, to)) {
    throw new InvalidProjectStatusTransitionError(from, to);
  }
}
