'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
} from '@cm/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { setStoredToken } from '@/lib/auth';

interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    roles: string[];
  };
}

export function AuthForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'BUILDER'>('CUSTOMER');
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
      const destination = response.user.roles.includes('BUILDER')
        ? '/builder/profile'
        : '/builders';
      router.push(destination);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>{mode === 'signIn' ? t('signInTitle') : t('signUpTitle')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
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
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? t('working') : mode === 'signIn' ? t('submitSignIn') : t('submitSignUp')}
          </Button>
          <button
            type="button"
            className="w-full text-center text-sm text-emerald-700 hover:underline"
            onClick={() => {
              setMode(mode === 'signIn' ? 'signUp' : 'signIn');
              setError(null);
            }}
          >
            {mode === 'signIn' ? t('switchToSignUp') : t('switchToSignIn')}
          </button>
        </form>
      </CardContent>
    </Card>
  );
}
