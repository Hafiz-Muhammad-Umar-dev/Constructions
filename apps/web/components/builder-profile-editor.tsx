'use client';

import { useEffect, useState } from 'react';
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
import { ApiError, apiFetch } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import type { CatalogLocation, ProviderDetail, ProviderMine, Specialty } from '@/lib/marketplace';
import { VerificationBadge } from './verification-badge';

function locationLabel(location: CatalogLocation): string {
  return location.area ? `${location.city} — ${location.area}` : location.city;
}

export function BuilderProfileEditor() {
  const t = useTranslations('marketplace.profileEditor');
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<ProviderMine[]>([]);
  const [locations, setLocations] = useState<CatalogLocation[]>([]);
  const [specialties, setSpecialties] = useState<Specialty[]>([]);
  const [selectedId, setSelectedId] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [locationId, setLocationId] = useState('');
  const [specialtyIds, setSpecialtyIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const stored = getStoredToken();
    setToken(stored);
    if (!stored) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void Promise.all([
      apiFetch<ProviderMine[]>('/providers/me', { token: stored }),
      apiFetch<CatalogLocation[]>('/discovery/locations'),
      apiFetch<Specialty[]>('/discovery/specialties'),
    ])
      .then(([profileRows, locationRows, specialtyRows]) => {
        if (cancelled) return;
        setProfiles(profileRows);
        setLocations(locationRows);
        setSpecialties(specialtyRows);
        const first = profileRows[0];
        if (first) {
          setSelectedId(first.id);
          applyProfile(first);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('error'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function applyProfile(profile: ProviderMine): void {
    setDisplayName(profile.displayName);
    setHeadline(profile.headline ?? '');
    setBio(profile.bio ?? '');
    setYearsOfExperience(
      profile.yearsOfExperience === null ? '' : String(profile.yearsOfExperience),
    );
    setLocationId(profile.location?.id ?? '');
    setSpecialtyIds(profile.specialties.map((specialty) => specialty.id));
    setSuccess(null);
    setError(null);
  }

  function selectProfile(id: string): void {
    setSelectedId(id);
    const profile = profiles.find((item) => item.id === id);
    if (profile) applyProfile(profile);
  }

  function toggleSpecialty(id: string): void {
    setSpecialtyIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  async function save(): Promise<void> {
    if (!token || !selectedProfile) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const parsedYears = yearsOfExperience.trim() === '' ? null : Number(yearsOfExperience);
      if (parsedYears !== null && (!Number.isInteger(parsedYears) || parsedYears < 0)) {
        throw new ApiError(400, t('error'));
      }
      const updated = await apiFetch<ProviderDetail>(`/providers/${selectedProfile.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          displayName: displayName.trim(),
          headline: headline.trim() || null,
          bio: bio.trim() || null,
          yearsOfExperience: parsedYears,
          locationId: locationId || null,
          specialtyIds,
        }),
      });
      setProfiles((current) =>
        current.map((profile) =>
          profile.id === updated.id
            ? {
                ...profile,
                displayName: updated.displayName,
                headline: updated.headline,
                bio: updated.bio,
                verificationStatus: updated.verificationStatus,
                yearsOfExperience: updated.yearsOfExperience,
                location: updated.location,
                specialties: updated.specialties,
              }
            : profile,
        ),
      );
      setSuccess(t('saved'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-slate-500">{t('loading')}</p>;
  if (!token)
    return (
      <Card>
        <CardContent className="p-6 text-sm text-slate-600">{t('signInRequired')}</CardContent>
      </Card>
    );
  if (profiles.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('noProfile')}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const selectedProfile = profiles.find((profile) => profile.id === selectedId) ?? profiles[0];
  if (!selectedProfile) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('subtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{selectedProfile.organization.name}</CardTitle>
              <CardDescription>
                {selectedProfile.myRole} ·{' '}
                <VerificationBadge status={selectedProfile.verificationStatus} />
              </CardDescription>
            </div>
            {profiles.length > 1 ? (
              <div className="w-64 space-y-1">
                <Label htmlFor="profile-select">{t('orgLabel')}</Label>
                <Select
                  id="profile-select"
                  value={selectedProfile.id}
                  onChange={(event) => selectProfile(event.target.value)}
                >
                  {profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.organization.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {!selectedProfile.canManage ? (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">{t('readOnly')}</p>
          ) : null}
          <form
            className="mt-2 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-display-name">{t('displayName')}</Label>
                <Input
                  id="profile-display-name"
                  required
                  minLength={2}
                  maxLength={120}
                  disabled={!selectedProfile.canManage}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-headline">{t('headline')}</Label>
                <Input
                  id="profile-headline"
                  maxLength={160}
                  disabled={!selectedProfile.canManage}
                  value={headline}
                  onChange={(event) => setHeadline(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-years">{t('yearsOfExperience')}</Label>
                <Input
                  id="profile-years"
                  type="number"
                  min={0}
                  max={80}
                  disabled={!selectedProfile.canManage}
                  value={yearsOfExperience}
                  onChange={(event) => setYearsOfExperience(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-location">{t('location')}</Label>
                <Select
                  id="profile-location"
                  disabled={!selectedProfile.canManage}
                  value={locationId}
                  onChange={(event) => setLocationId(event.target.value)}
                >
                  <option value="">{t('selectLocation')}</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {locationLabel(location)}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-bio">{t('bio')}</Label>
              <Textarea
                id="profile-bio"
                maxLength={4000}
                disabled={!selectedProfile.canManage}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>{t('specialties')}</Label>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {specialties.map((specialty) => (
                  <label
                    key={specialty.id}
                    className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      disabled={!selectedProfile.canManage}
                      checked={specialtyIds.includes(specialty.id)}
                      onChange={() => toggleSpecialty(specialty.id)}
                    />
                    {specialty.name}
                  </label>
                ))}
              </div>
            </div>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            {success ? (
              <Badge variant="success" className="px-3 py-1">
                {success}
              </Badge>
            ) : null}

            <Button type="submit" disabled={saving || !selectedProfile.canManage}>
              {saving ? t('saving') : t('save')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
