'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, apiFetch } from '@/lib/api';
import {
  SESSION_CHANGED_EVENT,
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
  type SessionUser,
} from '@/lib/auth';

interface SessionContextValue {
  user: SessionUser | null;
  token: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const activeToken = getStoredToken();
    setToken(activeToken);
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const current = await fetchCurrentUser(activeToken);
    setUser(current);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
    const onChange = () => {
      void refresh();
    };
    window.addEventListener(SESSION_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, onChange);
  }, [refresh]);

  const signOut = useCallback(async () => {
    const activeToken = getStoredToken();
    if (activeToken) {
      try {
        await apiFetch('/auth/logout', { method: 'POST', token: activeToken });
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
      }
    }
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, refresh, signOut }),
    [user, token, loading, refresh, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used within SessionProvider');
  return context;
}
