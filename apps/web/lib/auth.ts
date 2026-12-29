import { apiFetch } from './api';

export const AUTH_TOKEN_STORAGE_KEY = 'cm:session-token';
export const SESSION_CHANGED_EVENT = 'cm:session-changed';
export const SESSION_COOKIE_NAME = 'cm_session';
const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function writeSessionCookie(token: string | null): void {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  if (token === null) {
    document.cookie = `${SESSION_COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
    return;
  }
  document.cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Max-Age=${SESSION_COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
}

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
  writeSessionCookie(token);
  notifySessionChanged();
}

export function clearStoredToken(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  writeSessionCookie(null);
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
