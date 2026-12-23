'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Textarea,
} from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import {
  createAdminPaymentPolicy,
  deleteAdminPaymentPolicy,
  getAdminPaymentPolicies,
  getAdminPlatformSettings,
  updateAdminPaymentPolicy,
  upsertAdminPlatformSetting,
  type PaymentPolicyItem,
  type PlatformSettingItem,
} from '@/lib/settings';

export function AdminSettingsManager() {
  const t = useTranslations('admin.settings');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [policies, setPolicies] = useState<PaymentPolicyItem[]>([]);
  const [settings, setSettings] = useState<PlatformSettingItem[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const [editingPolicyId, setEditingPolicyId] = useState<string | null>(null);
  const [policyName, setPolicyName] = useState('');
  const [policyDescription, setPolicyDescription] = useState('');
  const [policyTrigger, setPolicyTrigger] = useState('MANUAL');
  const [feeType, setFeeType] = useState<'FIXED' | 'PERCENTAGE'>('FIXED');
  const [feeValue, setFeeValue] = useState('');
  const [currency, setCurrency] = useState('PKR');
  const [active, setActive] = useState(true);
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');

  const [editingSettingKey, setEditingSettingKey] = useState<string | null>(null);
  const [settingKey, setSettingKey] = useState('');
  const [settingValue, setSettingValue] = useState('');
  const [settingDescription, setSettingDescription] = useState('');

  useEffect(() => {
    setToken(getStoredToken());
    setTokenLoaded(true);
  }, []);

  useEffect(() => {
    if (!tokenLoaded) return;
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([getAdminPaymentPolicies(token), getAdminPlatformSettings(token)])
      .then(([policyData, settingData]) => {
        if (cancelled) return;
        setPolicies(policyData.items);
        setSettings(settingData.items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('loadError'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, tokenLoaded]);

  async function refresh(activeToken: string): Promise<void> {
    const [policyData, settingData] = await Promise.all([
      getAdminPaymentPolicies(activeToken),
      getAdminPlatformSettings(activeToken),
    ]);
    setPolicies(policyData.items);
    setSettings(settingData.items);
  }

  function resetPolicyForm(): void {
    setEditingPolicyId(null);
    setPolicyName('');
    setPolicyDescription('');
    setPolicyTrigger('MANUAL');
    setFeeType('FIXED');
    setFeeValue('');
    setCurrency('PKR');
    setActive(true);
    setEffectiveFrom('');
    setEffectiveTo('');
  }

  function startEditPolicy(policy: PaymentPolicyItem): void {
    setEditingPolicyId(policy.id);
    setPolicyName(policy.name);
    setPolicyDescription(policy.description ?? '');
    setPolicyTrigger(policy.trigger);
    setFeeType(policy.feeType === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED');
    setFeeValue(String(policy.feeValue));
    setCurrency(policy.currency);
    setActive(policy.active);
    setEffectiveFrom(policy.effectiveFrom ? policy.effectiveFrom.slice(0, 10) : '');
    setEffectiveTo(policy.effectiveTo ? policy.effectiveTo.slice(0, 10) : '');
    setError(null);
    setSuccess(null);
  }

  async function submitPolicy(): Promise<void> {
    if (!token) return;
    const parsedFee = Number(feeValue);
    if (!Number.isInteger(parsedFee) || parsedFee < 0) {
      setError(t('invalidFee'));
      return;
    }
    setBusy('policy');
    setError(null);
    setSuccess(null);
    try {
      const input = {
        name: policyName.trim(),
        description: policyDescription.trim() || null,
        trigger: policyTrigger.trim() || 'MANUAL',
        feeType,
        feeValue: parsedFee,
        currency: currency.trim() || 'PKR',
        active,
        effectiveFrom: effectiveFrom || null,
        effectiveTo: effectiveTo || null,
      };
      if (editingPolicyId) {
        await updateAdminPaymentPolicy(token, editingPolicyId, input);
      } else {
        await createAdminPaymentPolicy(token, input);
      }
      await refresh(token);
      resetPolicyForm();
      setSuccess(t('policySaved'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(null);
    }
  }

  async function togglePolicyActive(policy: PaymentPolicyItem): Promise<void> {
    if (!token) return;
    setBusy(`toggle-${policy.id}`);
    setError(null);
    setSuccess(null);
    try {
      await updateAdminPaymentPolicy(token, policy.id, { active: !policy.active });
      await refresh(token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(null);
    }
  }

  async function deletePolicy(policy: PaymentPolicyItem): Promise<void> {
    if (!token) return;
    if (!window.confirm(t('deleteConfirm'))) return;
    setBusy(`delete-${policy.id}`);
    setError(null);
    setSuccess(null);
    try {
      await deleteAdminPaymentPolicy(token, policy.id);
      await refresh(token);
      if (editingPolicyId === policy.id) resetPolicyForm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(null);
    }
  }

  function startNewSetting(): void {
    setEditingSettingKey(null);
    setSettingKey('');
    setSettingValue('');
    setSettingDescription('');
    setError(null);
    setSuccess(null);
  }

  function startEditSetting(setting: PlatformSettingItem): void {
    setEditingSettingKey(setting.key);
    setSettingKey(setting.key);
    setSettingValue(setting.value);
    setSettingDescription(setting.description ?? '');
    setError(null);
    setSuccess(null);
  }

  async function submitSetting(): Promise<void> {
    if (!token) return;
    setBusy('setting');
    setError(null);
    setSuccess(null);
    try {
      await upsertAdminPlatformSetting(token, settingKey.trim(), {
        value: settingValue,
        description: settingDescription.trim() || null,
      });
      await refresh(token);
      setEditingSettingKey(settingKey.trim());
      setSuccess(t('settingSaved'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(null);
    }
  }

  if (!tokenLoaded || loading) {
    return <p className="text-sm text-slate-500">{t('loading')}</p>;
  }

  if (!token) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-sm text-slate-600">
          <p>{t('signInRequired')}</p>
          <Link href="/sign-in" className="font-medium text-emerald-700 hover:underline">
            {tNav('signIn')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('subtitle')}</p>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {success ? <p className="text-sm text-emerald-700">{success}</p> : null}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">{t('policiesTitle')}</h2>
        {policies.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-slate-600">{t('policiesEmpty')}</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {policies.map((policy) => (
              <Card key={policy.id}>
                <CardContent className="space-y-2 p-4 text-sm text-slate-700">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{policy.name}</span>
                        <Badge variant={policy.active ? 'success' : 'default'}>
                          {policy.active ? t('policyActive') : t('policyInactive')}
                        </Badge>
                      </div>
                      {policy.description ? (
                        <p className="text-slate-600">{policy.description}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() => startEditPolicy(policy)}
                      >
                        {t('edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() => void togglePolicyActive(policy)}
                      >
                        {policy.active ? t('pausePolicy') : t('activatePolicy')}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busy !== null}
                        onClick={() => void deletePolicy(policy)}
                      >
                        {t('delete')}
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    {policy.feeType} · {policy.feeValue} {policy.currency} · {t('triggerLabel')}:{' '}
                    {policy.trigger} · {policy.scope}
                  </p>
                  <p className="text-xs text-slate-500">
                    {policy.effectiveFrom
                      ? `${t('effectiveFromLabel')}: ${formatDateTimePKT(policy.effectiveFrom)}`
                      : ''}
                    {policy.effectiveTo
                      ? ` · ${t('effectiveToLabel')}: ${formatDateTimePKT(policy.effectiveTo)}`
                      : ''}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>
              {editingPolicyId ? t('policyFormEditTitle') : t('policyFormCreateTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submitPolicy();
              }}
            >
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="policy-name">{t('nameLabel')}</Label>
                  <Input
                    id="policy-name"
                    required
                    minLength={2}
                    maxLength={120}
                    value={policyName}
                    onChange={(event) => setPolicyName(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="policy-trigger">{t('triggerLabel')}</Label>
                  <Input
                    id="policy-trigger"
                    maxLength={60}
                    value={policyTrigger}
                    placeholder="MANUAL"
                    onChange={(event) => setPolicyTrigger(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="policy-fee-type">{t('feeTypeLabel')}</Label>
                  <Select
                    id="policy-fee-type"
                    value={feeType}
                    onChange={(event) =>
                      setFeeType(event.target.value === 'PERCENTAGE' ? 'PERCENTAGE' : 'FIXED')
                    }
                  >
                    <option value="FIXED">{t('feeTypeFixed')}</option>
                    <option value="PERCENTAGE">{t('feeTypePercentage')}</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="policy-fee-value">{t('feeValueLabel')}</Label>
                  <Input
                    id="policy-fee-value"
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={feeValue}
                    onChange={(event) => setFeeValue(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="policy-currency">{t('currencyLabel')}</Label>
                  <Input
                    id="policy-currency"
                    required
                    maxLength={3}
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="policy-effective-from">{t('effectiveFromLabel')}</Label>
                  <Input
                    id="policy-effective-from"
                    type="date"
                    value={effectiveFrom}
                    onChange={(event) => setEffectiveFrom(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="policy-effective-to">{t('effectiveToLabel')}</Label>
                  <Input
                    id="policy-effective-to"
                    type="date"
                    value={effectiveTo}
                    onChange={(event) => setEffectiveTo(event.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(event) => setActive(event.target.checked)}
                    className="h-4 w-4"
                  />
                  {t('activeLabel')}
                </label>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="policy-description">{t('descriptionLabel')}</Label>
                <Textarea
                  id="policy-description"
                  maxLength={1000}
                  value={policyDescription}
                  onChange={(event) => setPolicyDescription(event.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy !== null}>
                  {busy === 'policy'
                    ? t('saving')
                    : editingPolicyId
                      ? t('updatePolicy')
                      : t('createPolicy')}
                </Button>
                {editingPolicyId ? (
                  <Button variant="outline" disabled={busy !== null} onClick={resetPolicyForm}>
                    {t('cancel')}
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">{t('settingsTitle')}</h2>
          <Button size="sm" variant="outline" disabled={busy !== null} onClick={startNewSetting}>
            {t('newSetting')}
          </Button>
        </div>

        {settings.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-slate-600">{t('settingsEmpty')}</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {settings.map((setting) => (
              <Card key={setting.id}>
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm text-slate-700">
                  <div className="space-y-1">
                    <p className="font-mono text-sm font-semibold text-slate-900">{setting.key}</p>
                    <p className="break-words text-slate-700">{setting.value}</p>
                    {setting.description ? (
                      <p className="text-xs text-slate-500">{setting.description}</p>
                    ) : null}
                    <p className="text-xs text-slate-400">
                      {t('updatedAtLabel')}: {formatDateTimePKT(setting.updatedAt)}
                      {setting.updatedBy ? ` · ${setting.updatedBy.email}` : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => startEditSetting(setting)}
                  >
                    {t('edit')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>
              {editingSettingKey ? t('settingsFormEditTitle') : t('settingsFormCreateTitle')}
            </CardTitle>
            {editingSettingKey ? <CardDescription>{t('keyLockedHint')}</CardDescription> : null}
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submitSetting();
              }}
            >
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="setting-key">{t('keyLabel')}</Label>
                  <Input
                    id="setting-key"
                    required
                    minLength={2}
                    maxLength={100}
                    disabled={editingSettingKey !== null}
                    placeholder={t('keyPlaceholder')}
                    value={settingKey}
                    onChange={(event) => setSettingKey(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="setting-description">{t('descriptionLabel')}</Label>
                  <Input
                    id="setting-description"
                    maxLength={500}
                    value={settingDescription}
                    onChange={(event) => setSettingDescription(event.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setting-value">{t('valueLabel')}</Label>
                <Textarea
                  id="setting-value"
                  maxLength={2000}
                  value={settingValue}
                  onChange={(event) => setSettingValue(event.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={busy !== null}>
                  {busy === 'setting' ? t('saving') : t('saveSetting')}
                </Button>
                {editingSettingKey ? (
                  <Button variant="outline" disabled={busy !== null} onClick={startNewSetting}>
                    {t('cancel')}
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
