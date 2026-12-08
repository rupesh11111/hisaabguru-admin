'use client';

import { ClipboardCheck, Package, Receipt, RefreshCw, Store, Users } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Button, ErrorNote, PageHeader, Skeleton, StatTile } from '@/components/ui';
import { adminApi } from '@/lib/api';

import { BreakdownCard } from './breakdown-card';
import { QuickLinks } from './quick-links';
import { useFetch } from '@/lib/use-fetch';

const nf = new Intl.NumberFormat('en-IN');

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Admin',
  USER: 'User',
};

export function OverviewView() {
  const { data: stats, loading, error, reload } = useFetch(
    'stats',
    () => adminApi.stats(),
    'Could not load stats',
  );
  const t = stats?.totals;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Platform overview"
        description={
          t ? (
            <>
              <span className="tnum">{nf.format(t.shops)}</span> shops ·{' '}
              <span className="tnum">{nf.format(t.users)}</span> users across the platform
            </>
          ) : (
            'Platform-wide counts.'
          )
        }
        actions={
          <Button variant="secondary" onClick={reload} loading={loading && !!stats}>
            {loading && stats ? null : <RefreshCw />}
            Refresh
          </Button>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {t ? (
          <>
            <StatTile label="Users" value={nf.format(t.users)} icon={<Users />} />
            <StatTile label="Shops" value={nf.format(t.shops)} icon={<Store />} />
            <StatTile label="Bills" value={nf.format(t.bills)} icon={<Receipt />} />
            <StatTile label="Catalog products" value={nf.format(t.products)} icon={<Package />} />
            <TileLink href="/products?scope=local" attention={t.pendingProducts > 0}>
              <StatTile
                label="Pending review"
                value={nf.format(t.pendingProducts)}
                hint={t.pendingProducts > 0 ? 'Review local products →' : 'Nothing waiting'}
                icon={<ClipboardCheck />}
              />
            </TileLink>
          </>
        ) : (
          Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-5 shadow-sm">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-3 h-8 w-24" />
            </div>
          ))
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <BreakdownCard
          title="Users by plan tier"
          subtitle="The tier each account holds."
          entries={stats ? Object.entries(stats.byTier) : null}
          loading={loading}
        />
        <BreakdownCard
          title="Users by platform role"
          subtitle="Admin access is gated on permissions, not this role alone."
          entries={stats ? Object.entries(stats.byRole) : null}
          labels={ROLE_LABEL}
          loading={loading}
        />
      </div>

      <QuickLinks />
    </div>
  );
}

/** A stat tile that is also a link; gold ring when it needs attention. */
function TileLink({
  href,
  attention,
  children,
}: {
  href: string;
  attention: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={
        attention
          ? 'rounded-xl ring-2 ring-accent/50 transition hover:ring-accent focus-visible:outline-2 focus-visible:outline-brand [&_p.tnum]:text-accent-deep'
          : 'rounded-xl transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-brand'
      }>
      {children}
    </Link>
  );
}
