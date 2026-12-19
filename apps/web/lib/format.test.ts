import { describe, expect, it } from 'vitest';
import { buildApiUrl } from './api';
import { formatDateTimePKT, formatPKR } from './format';

describe('format', () => {
  it('formats PKR from minor units', () => {
    expect(formatPKR(150000)).toMatch(/1,500/);
    expect(formatPKR(0)).toMatch(/0/);
  });

  it('displays UTC timestamps in Asia/Karachi time', () => {
    const formatted = formatDateTimePKT('2026-01-15T10:00:00Z');
    expect(formatted).toMatch(/(3:00|15:00)/);
    expect(formatted).not.toMatch(/10:00/);
  });
});

describe('api url', () => {
  it('normalises paths', () => {
    expect(buildApiUrl('/health')).toMatch(/\/api\/v1\/health$/);
    expect(buildApiUrl('auth/me')).toMatch(/\/api\/v1\/auth\/me$/);
  });
});
