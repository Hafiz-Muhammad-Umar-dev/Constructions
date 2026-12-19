import {
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
  generateOpaqueToken,
  safeStringEquals,
} from './crypto';

describe('crypto utils', () => {
  it('hashes and verifies passwords', async () => {
    const hash = await hashPassword('Password123');
    expect(hash).not.toBe('Password123');
    expect(await verifyPassword('Password123', hash)).toBe(true);
    expect(await verifyPassword('WrongPassword1', hash)).toBe(false);
  }, 20_000);

  it('generates unique opaque tokens and hashes them deterministically', () => {
    const a = generateOpaqueToken();
    const b = generateOpaqueToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(40);
    expect(hashOpaqueToken(a)).toBe(hashOpaqueToken(a));
    expect(hashOpaqueToken(a)).not.toBe(hashOpaqueToken(b));
    expect(hashOpaqueToken(a)).not.toBe(a);
  });

  it('compares strings safely', () => {
    expect(safeStringEquals('abc', 'abc')).toBe(true);
    expect(safeStringEquals('abc', 'abd')).toBe(false);
    expect(safeStringEquals('abc', 'abcd')).toBe(false);
  });
});
