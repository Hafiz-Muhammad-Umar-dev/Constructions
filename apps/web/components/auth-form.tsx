'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { homePathForRoles } from '@cm/shared';
import { Button, Input, Label, Select } from '@cm/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { setStoredToken } from '@/lib/auth';
import { Alert } from './ui-states';

interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    roles: string[];
  };
}

export function AuthForm({
  initialMode = 'signIn',
  initialRole = 'CUSTOMER',
}: {
  initialMode?: 'signIn' | 'signUp';
  initialRole?: 'CUSTOMER' | 'BUILDER';
}) {
  const t = useTranslations('auth');
  const router = useRouter();
  const [mode, setMode] = useState<'signIn' | 'signUp'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'BUILDER'>(initialRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const response =
        mode === 'signIn'
          ? await apiFetch<AuthResponse>('/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email: email.trim(), password }),
            })
          : await apiFetch<AuthResponse>('/auth/signup', {
              method: 'POST',
              body: JSON.stringify({
                email: email.trim(),
                password,
                fullName: fullName.trim(),
                role,
              }),
            });

      setStoredToken(response.token);
      const destination = homePathForRoles(response.user.roles);
      router.push(destination);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div>
        <h2 className="font-display text-3xl leading-tight tracking-tight text-ink">
          {mode === 'signIn' ? t('signInTitle') : t('signUpTitle')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t('subtitle')}</p>
      </div>

      <form
        className="mt-7 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {mode === 'signUp' ? (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="auth-full-name">{t('fullName')}</Label>
              <Input
                id="auth-full-name"
                required
                minLength={2}
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="auth-role">{t('role')}</Label>
              <Select
                id="auth-role"
                value={role}
                onChange={(event) => setRole(event.target.value as 'CUSTOMER' | 'BUILDER')}
              >
                <option value="CUSTOMER">{t('roleCustomer')}</option>
                <option value="BUILDER">{t('roleBuilder')}</option>
              </Select>
            </div>
          </>
        ) : null}
        <div className="space-y-1.5">
          <Label htmlFor="auth-email">{t('email')}</Label>
          <Input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="auth-password">{t('password')}</Label>
          <Input
            id="auth-password"
            type="password"
            required
            minLength={mode === 'signUp' ? 8 : undefined}
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error ? <Alert variant="error">{error}</Alert> : null}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? t('working') : mode === 'signIn' ? t('submitSignIn') : t('submitSignUp')}
        </Button>
        <button
          type="button"
          className="w-full rounded-xl px-2 py-2 text-center text-sm font-semibold text-brand-700 underline-offset-4 transition-colors hover:text-brand-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          onClick={() => {
            setMode(mode === 'signIn' ? 'signUp' : 'signIn');
            setError(null);
          }}
        >
          {mode === 'signIn' ? t('switchToSignUp') : t('switchToSignIn')}
        </button>
      </form>
    </div>
  );
}
