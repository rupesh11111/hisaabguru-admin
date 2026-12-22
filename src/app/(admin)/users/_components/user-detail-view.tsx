'use client';

import { CalendarClock, CreditCard, Store, Users } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  Avatar,
  Badge,
  Card,
  ErrorNote,
  PageHeader,
  Person,
  Skeleton,
  StatTile,
  useToast,
} from '@/components/ui';
import { WalletCard } from '@/components/wallet-card';
import { subscriptionsApi } from '@/lib/api';
import { fmtDateTime, fmtLanguage, fmtRelative } from '@/lib/format';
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
        title={user.name?.trim() || user.billName?.trim() || user.phoneNumber}
        leading={
          <Avatar name={user.name?.trim() || user.billName} photoUrl={user.photoUrl} size="lg" />
        }
        description={
          <>
            <BackLink /> ·{' '}
            {user.name?.trim() || user.billName?.trim() ? (
              <span className="tnum">{user.phoneNumber} · </span>
            ) : null}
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
          value={
            subscription?.expiresAt
              ? fmtRelative(subscription.expiresAt)
              : subscription
                ? 'Never'
                : '—'
          }
          hint={
            subscription?.expiresAt
              ? formatWhen(subscription.expiresAt)
              : subscription
                ? 'Lifetime'
                : undefined
          }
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
              <Fact label="Name">
                {user.name?.trim() ? (
                  <span className="font-semibold">{user.name}</span>
                ) : (
                  <span className="flex flex-col">
                    <span className="italic text-muted">Not given</span>
                    {user.billName?.trim() ? (
                      <span className="text-xs text-muted">
                        On their bills: <span className="text-ink">{user.billName}</span>
                      </span>
                    ) : null}
                  </span>
                )}
              </Fact>
              <Fact label="Phone">
                <span className="tnum font-semibold">{user.phoneNumber}</span>
              </Fact>
              <Fact label="Email">
                {user.email ? (
                  <a
                    href={`mailto:${user.email}`}
                    className="break-all hover:text-brand-deep hover:underline">
                    {user.email}
                  </a>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </Fact>
              <Fact label="Language">{fmtLanguage(user.language)}</Fact>
              <Fact label="Sign-in">
                {user.hasPassword === undefined ? (
                  <span className="text-muted">—</span>
                ) : user.hasPassword ? (
                  <Badge dot tone="ok" label="Password + OTP" />
                ) : (
                  <Badge label="OTP only" />
                )}
                {user.passwordLockedUntil ? (
                  <span className="mt-1 block text-xs text-danger">
                    Password locked till {fmtDateTime(user.passwordLockedUntil)}
                  </span>
                ) : null}
              </Fact>
              <Fact label="Last active">
                {user.lastActiveAt ? (
                  <span title={fmtDateTime(user.lastActiveAt)}>
                    {fmtRelative(user.lastActiveAt)}
                  </span>
                ) : (
                  <span className="text-muted">Never</span>
                )}
              </Fact>
              <Fact label="Devices">
                {user.devices && user.devices.length > 0 ? (
                  <span className="flex flex-col gap-0.5">
                    {user.devices.map((d, i) => (
                      <span key={i} title={fmtDateTime(d.lastSeenAt)}>
                        {DEVICE_LABEL[d.platform] ?? d.platform}
                        <span className="text-muted"> · seen {fmtRelative(d.lastSeenAt)}</span>
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="text-muted">No push device</span>
                )}
              </Fact>
              <Fact label="Referral code">
                {user.referralCode ? (
                  <span className="font-mono text-xs">{user.referralCode}</span>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </Fact>
              <Fact label="Referred by">
                {user.referredBy ? (
                  <Link
                    href={`/users/${user.referredBy.id}`}
                    className="group block hover:text-brand-deep">
                    <Person
                      name={user.referredBy.name}
                      sub={
                        <span className="tnum">
                          <span className="group-hover:underline">
                            {user.referredBy.phoneNumber}
                          </span>{' '}
                          · {user.referredBy.status.toLowerCase()}
                        </span>
                      }
                    />
                  </Link>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </Fact>
              <Fact label="Free month">
                {user.trialUsedAt ? (
                  <span title={fmtDateTime(user.trialUsedAt)}>
                    Used {fmtRelative(user.trialUsedAt)}
                  </span>
                ) : (
                  <span className="text-muted">Not used</span>
                )}
              </Fact>
              {user.billingName || user.billingGstin ? (
                <Fact label="Invoice to">
                  <span className="flex flex-col gap-0.5">
                    {user.billingName ? <span>{user.billingName}</span> : null}
                    {user.billingGstin ? (
                      <span className="font-mono text-xs">{user.billingGstin}</span>
                    ) : null}
                  </span>
                </Fact>
              ) : null}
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

const DEVICE_LABEL: Record<string, string> = { ANDROID: 'Android', IOS: 'iPhone' };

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
