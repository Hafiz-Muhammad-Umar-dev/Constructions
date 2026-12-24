import { apiFetch } from './api';

export const AUTH_TOKEN_STORAGE_KEY = 'cm:session-token';
export const SESSION_CHANGED_EVENT = 'cm:session-changed';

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

function notifySessionChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  notifySessionChanged();
}

export function clearStoredToken(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  notifySessionChanged();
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
