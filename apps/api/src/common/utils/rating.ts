import { roundRatingAverage } from '@cm/shared';

export interface RatingDistributionEntry {
  rating: number;
  count: number;
}

export interface RatingSummary {
  average: number | null;
  count: number;
  distribution: RatingDistributionEntry[];
}

export function buildRatingSummary(
  rows: ReadonlyArray<{ rating: number; count: number }>,
): RatingSummary {
  const counts = new Map<number, number>();
  let total = 0;
  let weighted = 0;

  for (const row of rows) {
    if (row.count <= 0) continue;
    counts.set(row.rating, (counts.get(row.rating) ?? 0) + row.count);
    total += row.count;
    weighted += row.rating * row.count;
  }

  const distribution: RatingDistributionEntry[] = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: counts.get(rating) ?? 0,
  }));

  return {
    average: total > 0 ? roundRatingAverage(weighted / total) : null,
    count: total,
    distribution,
  };
}
