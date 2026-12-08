'use client';

import { RotateCcw, Save, Smartphone } from 'lucide-react';
import { useState } from 'react';

import { Badge, Button, Card, ConfirmDialog, Input, useToast } from '@/components/ui';
import { appReleaseApi, type AppRelease, type AppReleasePlatform } from '@/lib/api';
import { fmtDateTime, fmtRelative } from '@/lib/format';

import { compareVersions, VERSION } from './release-rules';

/**
 * One platform's release settings. The parent keys this on the saved row, so after a
 * save the form starts again from what the API now holds.
 */
export function PlatformEditor({
  platform,
  label,
  storeHint,
  storePlaceholder,
  current,
  onSaved,
}: {
  platform: AppReleasePlatform;
  label: string;
  storeHint: string;
  storePlaceholder: string;
  current: AppRelease | null;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [latest, setLatest] = useState(current?.latestVersion ?? '');
  const [min, setMin] = useState(current?.minVersion ?? '');
  const [storeUrl, setStoreUrl] = useState(current?.storeUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState<'min' | 'latest' | null>(null);

  const latestOk = VERSION.test(latest);
  const minOk = VERSION.test(min);
  const formatOk = latestOk && minOk;
  const orderOk = formatOk && compareVersions(min, latest) <= 0;
  const dirty =
    latest !== (current?.latestVersion ?? '') ||
    min !== (current?.minVersion ?? '') ||
    storeUrl !== (current?.storeUrl ?? '');
  // Raising the minimum locks people out; that deserves a second look.
  const raisesMin = !!current && formatOk && compareVersions(min, current.minVersion) > 0;
  // Raising the latest prompts every older install, so it gets a (milder) check too.
  const raisesLatest =
    formatOk && (!current || compareVersions(latest, current.latestVersion) > 0);

  const reset = () => {
    setLatest(current?.latestVersion ?? '');
    setMin(current?.minVersion ?? '');
    setStoreUrl(current?.storeUrl ?? '');
  };

  const save = async () => {
    setSaving(true);
    try {
      const saved = await appReleaseApi.set(platform, {
        latestVersion: latest,
        minVersion: min,
        storeUrl: storeUrl.trim() || null,
      });
      toast.success(
        `${label}: latest ${saved.latestVersion}, minimum ${saved.minVersion} saved.`,
      );
      setConfirming(null);
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
      setConfirming(null);
    } finally {
      setSaving(false);
    }
  };

  const onSave = () => {
    if (raisesMin) setConfirming('min');
    else if (raisesLatest) setConfirming('latest');
    else void save();
  };

  return (
    <Card
      title={label}
      subtitle={
        current
          ? `Updated ${fmtRelative(current.updatedAt)} · ${fmtDateTime(current.updatedAt)}`
          : 'Not set yet, so the app shows no update popup.'
      }
      actions={
        current ? (
          <Badge dot tone="ok" label="Live" />
        ) : (
          <Badge dot tone="neutral" label="Not set" />
        )
      }>
      <div className="flex flex-col gap-5">
        {current ? (
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-line bg-ground/60 p-3 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Latest</dt>
              <dd className="tnum mt-0.5 font-mono font-bold text-ink">{current.latestVersion}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Minimum</dt>
              <dd className="tnum mt-0.5 font-mono font-bold text-ink">{current.minVersion}</dd>
            </div>
          </dl>
        ) : null}

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-ink">Versions</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Latest version"
              value={latest}
              onChange={(e) => setLatest(e.target.value.trim())}
              placeholder="1.3.0"
              className="font-mono"
              error={latest && !latestOk ? 'Enter a version like 1.2.0.' : undefined}
              hint="Older installs see a dismissable “New version available” popup."
            />
            <Input
              label="Minimum version"
              value={min}
              onChange={(e) => setMin(e.target.value.trim())}
              placeholder="1.1.0"
              className="font-mono"
              error={
                min && !minOk
                  ? 'Enter a version like 1.2.0.'
                  : formatOk && !orderOk
                    ? 'Minimum version cannot be higher than the latest version.'
                    : undefined
              }
              hint="Older apps are blocked until they update."
            />
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-ink">Store link</h3>
          <Input
            label="Store link (optional)"
            value={storeUrl}
            onChange={(e) => setStoreUrl(e.target.value)}
            placeholder={storePlaceholder}
            hint={storeHint}
          />
        </section>

        <div className="-mx-5 -mb-5 flex items-center justify-between gap-3 border-t border-line bg-ground/60 px-5 py-3">
          <p className="text-xs text-muted">
            {dirty ? (
              raisesMin ? (
                <span className="font-semibold text-danger">This raises the minimum version.</span>
              ) : (
                'Unsaved changes'
              )
            ) : (
              'No changes'
            )}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={reset} disabled={!dirty || saving}>
              <RotateCcw />
              Reset
            </Button>
            <Button size="sm" disabled={!dirty || !orderOk} loading={saving} onClick={onSave}>
              {saving ? null : <Save />}
              Save
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirming === 'min'}
        title="Raise the minimum version?"
        message={`${label} apps older than ${min} will stop working immediately until the user updates from the store. Make sure ${latest} is live in the store.`}
        confirmLabel="Yes, raise it"
        loading={saving}
        onConfirm={() => void save()}
        onCancel={() => setConfirming(null)}
      />
      <ConfirmDialog
        open={confirming === 'latest'}
        title={`Announce ${latest}?`}
        message={`Every ${label} install older than ${latest} will see a “New version available” popup. Make sure ${latest} is live in the store first.`}
        confirmLabel="Save"
        tone="primary"
        loading={saving}
        onConfirm={() => void save()}
        onCancel={() => setConfirming(null)}>
        <p className="flex items-center gap-2 text-sm text-muted">
          <Smartphone className="size-4" />
          Users can dismiss it; nobody is blocked.
        </p>
      </ConfirmDialog>
    </Card>
  );
}
