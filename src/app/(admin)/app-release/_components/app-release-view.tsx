'use client';

import { Ban, BellRing, CloudDownload } from 'lucide-react';

import { Card, ErrorNote, PageHeader, Skeleton } from '@/components/ui';
import { appReleaseApi } from '@/lib/api';

import { useFetch } from '@/lib/use-fetch';
import { PlatformEditor } from './platform-editor';
import { PLATFORMS } from './release-rules';

export function AppReleaseView() {
  const { data: rows, error, reload } = useFetch(
    'app-releases',
    () => appReleaseApi.list(),
    'Could not load',
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="App release"
        description={
          <>
            Raise the latest version here only <strong>after</strong> the new build is live in
            the store.
          </>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <Card title="How updates reach users">
        <ul className="grid gap-4 text-sm md:grid-cols-3">
          <Rule icon={<BellRing />} title="Latest version">
            Users on an older app see a &quot;New version available&quot; popup, which they can
            dismiss for later.
          </Rule>
          <Rule icon={<Ban />} title="Minimum version" danger>
            Apps older than the minimum version <strong>stop working</strong> until they update,
            so raise it only when the old app is genuinely broken.
          </Rule>
          <Rule icon={<CloudDownload />} title="OTA updates">
            OTA updates (eas update) need nothing here; the app shows its own restart popup.
          </Rule>
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {rows === null && !error
          ? PLATFORMS.map((p) => (
              <div key={p.key} className="rounded-xl border border-line bg-surface p-5 shadow-sm">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="mt-2 h-4 w-56" />
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                </div>
                <Skeleton className="mt-4 h-10" />
              </div>
            ))
          : PLATFORMS.map((p) => {
              const current = rows?.find((r) => r.platform === p.key) ?? null;
              return (
                <PlatformEditor
                  // A new saved row remounts the form, so it restarts from the API's values.
                  key={`${p.key}:${current?.updatedAt ?? 'none'}`}
                  platform={p.key}
                  label={p.label}
                  storeHint={p.storeHint}
                  storePlaceholder={p.storePlaceholder}
                  current={current}
                  onSaved={reload}
                />
              );
            })}
      </div>
    </div>
  );
}

function Rule({
  icon,
  title,
  danger = false,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span
        className={
          danger
            ? 'flex size-8 shrink-0 items-center justify-center rounded-lg bg-danger-tint text-danger [&_svg]:size-4'
            : 'flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-tint text-brand-deep [&_svg]:size-4'
        }>
        {icon}
      </span>
      <span>
        <span className="block font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-muted">{children}</span>
      </span>
    </li>
  );
}
