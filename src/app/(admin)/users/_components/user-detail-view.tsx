'use client';

import { CalendarClock, CreditCard, Store, Users } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Badge, Card, ErrorNote, PageHeader, Skeleton, StatTile, useToast } from '@/components/ui';
import { WalletCard } from '@/components/wallet-card';
import { subscriptionsApi } from '@/lib/api';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import { useSession } from '@/lib/session';

import { formatWhen } from '../_lib/datetime';
import { roleBadge, STATUS_LABEL, STATUS_TONE } from '../_lib/tones';
import { useUserDetail } from '../_lib/use-user-detail';
import { PlatformRoleCard } from './platform-role-card';
import { SubscriptionCard } from './subscription-card';
import { MembershipsCard, OwnedShopsCard, PlanHistoryCard } from './user-tables';

export function UserDetailView({ id }: { id: string }) {
  const toast = useToast();
  const { state } = useSession();
  const { data, error, patch, reload } = useUserDetail(id);

  const isSuper = state.status === 'authenticated' && state.user.platformRole === 'SUPER_ADMIN';
  // The API refuses self-edits on both role and plan — reflect that instead of 403ing.
  const isSelf = state.status === 'authenticated' && state.user.userId === id;

  if (!data) {
    return error ? (
      <div className="flex flex-col gap-6">
        <PageHeader title="User" description={<BackLink />} />
        <ErrorNote message={error} />
      </div>
    ) : (
      <DetailSkeleton />
    );
  }

  const { user, subscription, history, plans, roles } = data;
  const defaultShop = user.memberships.find((m) => m.shopId === user.defaultShopId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={user.phoneNumber}
        description={
          <>
            <BackLink /> ·{' '}
            {subscription
              ? `${subscription.planLabel} · ${STATUS_LABEL[subscription.status] ?? subscription.status}`
              : 'No plan assigned'}
            {subscription?.expiresAt
              ? ` · expires ${formatWhen(subscription.expiresAt)}`
              : subscription
                ? ' · lifetime'
                : ''}
          </>
        }
      />

      {/* A failed reload keeps the last good data on screen; say so above it. */}
      {error ? <ErrorNote message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Plan"
          value={subscription?.planLabel ?? 'None'}
          hint={subscription ? STATUS_LABEL[subscription.status] : 'Never assigned'}
          icon={<CreditCard />}
        />
        <StatTile
          label="Expires"
          value={subscription?.expiresAt ? fmtRelative(subscription.expiresAt) : subscription ? 'Never' : '—'}
          hint={subscription?.expiresAt ? formatWhen(subscription.expiresAt) : subscription ? 'Lifetime' : undefined}
          icon={<CalendarClock />}
        />
        <StatTile label="Shops owned" value={user.ownedShops.length} icon={<Store />} />
        <StatTile label="Memberships" value={user.memberships.length} icon={<Users />} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <SubscriptionCard
            key={user.id}
            userId={user.id}
            subscription={subscription}
            plans={plans}
            disabled={isSelf}
            onChanged={(next) => {
              patch({ subscription: next });
              toast.success(`Plan set to ${next.planLabel} (${next.status}).`);
              void subscriptionsApi
                .history(id)
                .then((h) => patch({ history: h }))
                .catch(() => undefined);
            }}
          />
          <WalletCard userId={user.id} />
          <MembershipsCard user={user} roles={roles} onChanged={reload} />
          <OwnedShopsCard shops={user.ownedShops} />
          <PlanHistoryCard history={history} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Card title="Profile">
            <dl className="flex flex-col gap-3 text-sm">
              <Fact label="Phone">
                <span className="tnum font-semibold">{user.phoneNumber}</span>
              </Fact>
              <Fact label="Role">
                <Badge {...roleBadge(user.platformRole)} />
              </Fact>
              <Fact label="Plan">
                {subscription ? (
                  <span className="flex flex-wrap items-center gap-2">
                    {subscription.planLabel}
                    <Badge
                      dot
                      label={STATUS_LABEL[subscription.status] ?? subscription.status}
                      tone={STATUS_TONE[subscription.status] ?? 'neutral'}
                    />
                  </span>
                ) : (
                  <span className="text-muted">None</span>
                )}
              </Fact>
              <Fact label="Default shop">
                {defaultShop ? (
                  <Link
                    href={`/shops/${defaultShop.shopId}`}
                    className="font-semibold hover:text-brand-deep hover:underline">
                    {defaultShop.shopName}
                  </Link>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </Fact>
              <Fact label="Joined">{fmtDateTime(user.createdAt)}</Fact>
              <Fact label="User ID">
                <span className="font-mono text-xs break-all text-muted">{user.id}</span>
              </Fact>
            </dl>
          </Card>

          <PlatformRoleCard
            user={user}
            isSuper={isSuper}
            isSelf={isSelf}
            onChanged={(next) => patch({ user: next })}
          />
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/users" className="font-semibold text-muted hover:text-ink hover:underline">
      Users
    </Link>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-center gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-96 rounded-xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
