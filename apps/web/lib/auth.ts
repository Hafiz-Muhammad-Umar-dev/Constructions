import { apiFetch } from './api';

export const AUTH_TOKEN_STORAGE_KEY = 'cm:session-token';

export interface SessionUser {
  id: string;
  email: string;
  status: string;
  roles: string[];
  profile: {
    fullName: string;
    phone: string | null;
    avatarUrl: string | null;
    locale: string;
    timezone: string;
  } | null;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
}

export async function fetchCurrentUser(token?: string): Promise<SessionUser | null> {
  const activeToken = token ?? getStoredToken();
  if (!activeToken) return null;
  try {
    return await apiFetch<SessionUser>('/auth/me', { token: activeToken });
  } catch {
    return null;
  }
}
