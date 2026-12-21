import { describe, expect, it } from 'vitest';
import {
  calculateAverageRating,
  isProjectMediaType,
  isProviderVerificationStatus,
  isReviewStatus,
  isValidReviewRating,
  roundRatingAverage,
} from './marketplace';

describe('marketplace helpers', () => {
  it('validates review ratings within the 1-5 integer range', () => {
    expect(isValidReviewRating(1)).toBe(true);
    expect(isValidReviewRating(5)).toBe(true);
    expect(isValidReviewRating(0)).toBe(false);
    expect(isValidReviewRating(6)).toBe(false);
    expect(isValidReviewRating(4.5)).toBe(false);
  });

  it('computes average rating and returns null without valid ratings', () => {
    expect(calculateAverageRating([])).toBeNull();
    expect(calculateAverageRating([99, -1])).toBeNull();
    expect(calculateAverageRating([5, 4, 4])).toBe(4.33);
    expect(calculateAverageRating([5, 1])).toBe(3);
  });

  it('rounds rating averages to two decimals', () => {
    expect(roundRatingAverage(4.333333)).toBe(4.33);
    expect(roundRatingAverage(4.5)).toBe(4.5);
  });

  it('recognizes status and media type strings', () => {
    expect(isProviderVerificationStatus('VERIFIED')).toBe(true);
    expect(isProviderVerificationStatus('APPROVED')).toBe(false);
    expect(isProjectMediaType('IMAGE')).toBe(true);
    expect(isProjectMediaType('AUDIO')).toBe(false);
    expect(isReviewStatus('PUBLISHED')).toBe(true);
    expect(isReviewStatus('DELETED')).toBe(false);
  });
});
