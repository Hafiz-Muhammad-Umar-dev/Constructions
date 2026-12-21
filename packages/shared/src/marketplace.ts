export const PROVIDER_VERIFICATION_STATUSES = [
  'UNVERIFIED',
  'PENDING',
  'VERIFIED',
  'REJECTED',
] as const;
export type ProviderVerificationStatus = (typeof PROVIDER_VERIFICATION_STATUSES)[number];

export function isProviderVerificationStatus(value: unknown): value is ProviderVerificationStatus {
  return (
    typeof value === 'string' &&
    (PROVIDER_VERIFICATION_STATUSES as readonly string[]).includes(value)
  );
}

export const PROJECT_MEDIA_TYPES = ['IMAGE', 'VIDEO', 'DOCUMENT'] as const;
export type ProjectMediaType = (typeof PROJECT_MEDIA_TYPES)[number];

export function isProjectMediaType(value: unknown): value is ProjectMediaType {
  return typeof value === 'string' && (PROJECT_MEDIA_TYPES as readonly string[]).includes(value);
}

export const REVIEW_STATUSES = ['PUBLISHED', 'HIDDEN'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export function isReviewStatus(value: unknown): value is ReviewStatus {
  return typeof value === 'string' && (REVIEW_STATUSES as readonly string[]).includes(value);
}

export const REVIEW_RATING_MIN = 1;
export const REVIEW_RATING_MAX = 5;

export function isValidReviewRating(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= REVIEW_RATING_MIN &&
    value <= REVIEW_RATING_MAX
  );
}

/** Rounds an aggregate rating to at most two decimals for consistent API output. */
export function roundRatingAverage(average: number): number {
  return Math.round(average * 100) / 100;
}

/**
 * Computes an average rating from individual review ratings.
 * Returns null when there are no valid ratings.
 */
export function calculateAverageRating(ratings: readonly number[]): number | null {
  const valid = ratings.filter(isValidReviewRating);
  if (valid.length === 0) return null;
  const total = valid.reduce((sum, rating) => sum + rating, 0);
  return roundRatingAverage(total / valid.length);
}

export const DEFAULT_PROVIDER_PAGE_SIZE = 12;
export const MAX_PROVIDER_PAGE_SIZE = 50;
