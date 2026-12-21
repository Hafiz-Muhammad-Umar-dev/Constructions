import { describe, expect, it } from 'vitest';
import {
  createProjectSchema,
  createReviewSchema,
  providerSearchSchema,
  updateProjectSchema,
  updateProviderProfileSchema,
  updateReviewSchema,
} from './index';

describe('provider discovery schemas', () => {
  it('applies defaults and coerces query params', () => {
    const parsed = providerSearchSchema.parse({});
    expect(parsed).toMatchObject({
      sort: 'newest',
      page: 1,
      pageSize: 12,
    });
    expect(parsed.verifiedOnly).toBeUndefined();

    const withFilters = providerSearchSchema.parse({
      q: '  karachi builders ',
      city: 'Karachi',
      area: '',
      specialty: 'residential-construction',
      verifiedOnly: 'true',
      sort: 'experience',
      page: '2',
      pageSize: '24',
    });
    expect(withFilters.q).toBe('karachi builders');
    expect(withFilters.area).toBeUndefined();
    expect(withFilters.verifiedOnly).toBe(true);
    expect(withFilters.page).toBe(2);
    expect(withFilters.pageSize).toBe(24);
  });

  it('rejects unknown query fields and oversized pages', () => {
    expect(providerSearchSchema.safeParse({ unknown: 'x' }).success).toBe(false);
    expect(providerSearchSchema.safeParse({ pageSize: '500' }).success).toBe(false);
    expect(providerSearchSchema.safeParse({ verifiedOnly: 'yes' }).success).toBe(false);
  });

  it('validates provider profile updates', () => {
    expect(updateProviderProfileSchema.safeParse({}).success).toBe(false);
    expect(
      updateProviderProfileSchema.safeParse({
        headline: 'Homes across Karachi',
        specialtyIds: ['spec-1', 'spec-2'],
      }).success,
    ).toBe(true);
    expect(
      updateProviderProfileSchema.safeParse({ specialtyIds: ['spec-1', 'spec-1'] }).success,
    ).toBe(false);
    expect(updateProviderProfileSchema.safeParse({ yearsOfExperience: -1 }).success).toBe(false);
  });
});

describe('portfolio schemas', () => {
  it('validates project creation with media and budget range', () => {
    const parsed = createProjectSchema.parse({
      title: 'DHA Villa',
      budgetMinPaisa: 10_000_000,
      budgetMaxPaisa: 20_000_000,
      media: [{ url: 'https://example.com/photo.jpg', caption: 'Front view' }],
    });
    expect(parsed.status).toBe('DRAFT');
    expect(parsed.media[0]?.mediaType).toBe('IMAGE');

    expect(
      createProjectSchema.safeParse({
        title: 'DHA Villa',
        budgetMinPaisa: 20_000_000,
        budgetMaxPaisa: 10_000_000,
      }).success,
    ).toBe(false);
  });

  it('rejects non-http media URLs and unknown fields', () => {
    expect(
      createProjectSchema.safeParse({
        title: 'DHA Villa',
        media: [{ url: 'ftp://example.com/photo.jpg' }],
      }).success,
    ).toBe(false);
    expect(createProjectSchema.safeParse({ title: 'DHA Villa', unexpected: true }).success).toBe(
      false,
    );
  });

  it('requires at least one field on project updates', () => {
    expect(updateProjectSchema.safeParse({}).success).toBe(false);
    expect(updateProjectSchema.safeParse({ status: 'PUBLISHED' }).success).toBe(true);
    expect(updateProjectSchema.safeParse({ media: [] }).success).toBe(true);
  });
});

describe('review schemas', () => {
  it('accepts ratings from 1 to 5 only', () => {
    expect(createReviewSchema.safeParse({ rating: 5, comment: 'Great work' }).success).toBe(true);
    expect(createReviewSchema.safeParse({ rating: 0 }).success).toBe(false);
    expect(createReviewSchema.safeParse({ rating: 6 }).success).toBe(false);
    expect(createReviewSchema.safeParse({ rating: 4.5 }).success).toBe(false);
  });

  it('requires changes on review updates', () => {
    expect(updateReviewSchema.safeParse({}).success).toBe(false);
    expect(updateReviewSchema.safeParse({ comment: 'Updated' }).success).toBe(true);
  });
});
