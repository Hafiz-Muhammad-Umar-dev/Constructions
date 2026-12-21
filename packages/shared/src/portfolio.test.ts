import { describe, expect, it } from 'vitest';
import { InvalidProjectStatusTransitionError } from './errors';
import {
  PROJECT_STATUSES,
  allowedProjectStatusTransitions,
  assertProjectStatusTransition,
  canTransitionProjectStatus,
  isProjectStatus,
} from './portfolio';

describe('project status state machine', () => {
  it('allows publishing a draft and unpublishing a published project', () => {
    expect(canTransitionProjectStatus('DRAFT', 'PUBLISHED')).toBe(true);
    expect(canTransitionProjectStatus('PUBLISHED', 'DRAFT')).toBe(true);
    expect(canTransitionProjectStatus('DRAFT', 'ARCHIVED')).toBe(true);
    expect(canTransitionProjectStatus('PUBLISHED', 'ARCHIVED')).toBe(true);
  });

  it('requires archived projects to be restored to draft before republishing', () => {
    expect(canTransitionProjectStatus('ARCHIVED', 'PUBLISHED')).toBe(false);
    expect(canTransitionProjectStatus('ARCHIVED', 'DRAFT')).toBe(true);
    expect(() => assertProjectStatusTransition('ARCHIVED', 'PUBLISHED')).toThrow(
      InvalidProjectStatusTransitionError,
    );
  });

  it('rejects self-transitions and invalid status strings', () => {
    for (const status of PROJECT_STATUSES) {
      expect(canTransitionProjectStatus(status, status)).toBe(false);
      expect(allowedProjectStatusTransitions(status).length).toBeGreaterThan(0);
    }
    expect(isProjectStatus('PUBLISHED')).toBe(true);
    expect(isProjectStatus('DELETED')).toBe(false);
  });
});
