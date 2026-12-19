import { describe, expect, it } from 'vitest';
import {
  createOrganizationSchema,
  loginSchema,
  signupSchema,
  updateUserProfileSchema,
} from './index';

describe('auth schemas', () => {
  it('accepts a valid customer signup with default role', () => {
    const parsed = signupSchema.parse({
      email: '  Test@Example.COM ',
      password: 'Password123',
      fullName: 'Ali Raza',
    });
    expect(parsed.email).toBe('test@example.com');
    expect(parsed.role).toBe('CUSTOMER');
  });

  it('accepts a builder signup with a Pakistani phone number', () => {
    const parsed = signupSchema.parse({
      email: 'builder@example.com',
      password: 'Password123',
      fullName: 'Sara Khan',
      phone: '03001234567',
      role: 'BUILDER',
    });
    expect(parsed.role).toBe('BUILDER');
    expect(parsed.phone).toBe('03001234567');
  });

  it('rejects weak passwords and invalid phones', () => {
    expect(
      signupSchema.safeParse({ email: 'a@b.com', password: 'password', fullName: 'Ali' }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        email: 'a@b.com',
        password: 'Password123',
        fullName: 'Ali',
        phone: '12345',
      }).success,
    ).toBe(false);
  });

  it('never allows self-signup as ADMIN', () => {
    expect(
      signupSchema.safeParse({
        email: 'a@b.com',
        password: 'Password123',
        fullName: 'Ali',
        role: 'ADMIN',
      }).success,
    ).toBe(false);
  });

  it('rejects unknown fields (strict)', () => {
    expect(
      signupSchema.safeParse({
        email: 'a@b.com',
        password: 'Password123',
        fullName: 'Ali',
        isAdmin: true,
      }).success,
    ).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
  });
});

describe('profile schemas', () => {
  it('requires at least one field on update', () => {
    expect(updateUserProfileSchema.safeParse({}).success).toBe(false);
    expect(updateUserProfileSchema.safeParse({ fullName: 'New Name' }).success).toBe(true);
  });
});

describe('organization schemas', () => {
  it('validates slugs', () => {
    expect(createOrganizationSchema.safeParse({ name: 'Build Co' }).success).toBe(true);
    expect(createOrganizationSchema.safeParse({ name: 'Build Co', slug: 'build-co' }).success).toBe(
      true,
    );
    expect(createOrganizationSchema.safeParse({ name: 'Build Co', slug: 'Bad Slug' }).success).toBe(
      false,
    );
  });
});
