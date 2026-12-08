'use client';

import { History, Store, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';

import { Badge, Card, DataTable, EmptyState, type Column } from '@/components/ui';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import type { ApiRole, SubscriptionHistoryEntry, UserDetail } from '@/lib/types';

import { formatWhen } from '../_lib/datetime';
import { STATUS_LABEL, STATUS_TONE } from '../_lib/tones';
import { MembershipRoleControl, OWNER_ROLE_KEY } from './membership-role-control';

/** Shop membership roles are the catalog minus the platform triad and OWNER. */
const PLATFORM_ROLE_KEYS = new Set(['SUPER_ADMIN', 'ADMIN', 'USER']);

type Membership = UserDetail['memberships'][number];
type OwnedShop = UserDetail['ownedShops'][number];

const shopLink = (id: string, name: string) => (
  <Link
    href={`/shops/${id}`}
    onClick={(e) => e.stopPropagation()}
    className="font-semibold text-ink hover:text-brand-deep hover:underline">
    {name}
  </Link>
);

export function MembershipsCard({
  user,
  roles,
  onChanged,
}: {
  user: UserDetail;
  roles: ApiRole[];
  onChanged: () => void;
}) {
  const router = useRouter();
  const options = useMemo(
    () => roles.filter((r) => !PLATFORM_ROLE_KEYS.has(r.key) && r.key !== OWNER_ROLE_KEY),
    [roles],
  );

  const columns: Column<Membership>[] = [
    {
      key: 'shop',
      header: 'Shop',
      cell: (m) => (
        <span className="block min-w-0">
          {shopLink(m.shopId, m.shopName)}
          <span className="block text-xs text-muted">{m.city}</span>
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      width: 'w-44',
      cell: (m) => (
        <MembershipRoleControl
          shopId={m.shopId}
          shopName={m.shopName}
          userId={user.id}
          currentRole={m.role}
          options={options}
          onChanged={onChanged}
        />
      ),
    },
    {
      key: 'permissions',
      header: 'Permissions',
      align: 'right',
      hideBelow: 'md',
      width: 'w-28',
      cell: (m) => <span className="tnum text-muted">{m.permissions.length}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      width: 'w-28',
      cell: (m) => (
        <Badge dot label={m.acceptedAt ? 'Active' : 'Pending'} tone={m.acceptedAt ? 'ok' : 'accent'} />
      ),
    },
  ];

  return (
    <Card
      flush
      className="overflow-hidden"
      title={`Memberships (${user.memberships.length})`}
      subtitle="Role within each shop. The OWNER role cannot be changed here — that needs an ownership transfer, which the backend does not support yet.">
      <DataTable
        columns={columns}
        rows={user.memberships}
        getRowId={(m) => m.id}
        onRowClick={(m) => router.push(`/shops/${m.shopId}`)}
        empty={<EmptyState icon={<Users />} title="Not a member of any shop" />}
      />
    </Card>
  );
}

const ownedColumns: Column<OwnedShop>[] = [
  { key: 'shop', header: 'Shop', cell: (s) => shopLink(s.id, s.shopName) },
  { key: 'city', header: 'City', cell: (s) => <span className="text-muted">{s.city || '—'}</span> },
  {
    key: 'created',
    header: 'Created',
    width: 'w-40',
    cell: (s) => (
      <span className="whitespace-nowrap text-muted" title={fmtDateTime(s.createdAt)}>
        {fmtRelative(s.createdAt)}
      </span>
    ),
  },
];

export function OwnedShopsCard({ shops }: { shops: OwnedShop[] }) {
  const router = useRouter();
  return (
    <Card flush className="overflow-hidden" title={`Owned shops (${shops.length})`}>
      <DataTable
        columns={ownedColumns}
        rows={shops}
        getRowId={(s) => s.id}
        onRowClick={(s) => router.push(`/shops/${s.id}`)}
        empty={<EmptyState icon={<Store />} title="Does not own any shops" />}
      />
    </Card>
  );
}

const historyColumns: Column<SubscriptionHistoryEntry>[] = [
  {
    key: 'plan',
    header: 'Plan',
    cell: (h) => <span className="font-semibold text-ink">{h.planLabel}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    width: 'w-28',
    cell: (h) => (
      <Badge dot label={STATUS_LABEL[h.status] ?? h.status} tone={STATUS_TONE[h.status] ?? 'neutral'} />
    ),
  },
  {
    key: 'span',
    header: 'From → to',
    cell: (h) => (
      <span className="tnum text-xs whitespace-nowrap text-muted">
        {formatWhen(h.startedAt)} → {h.endedAt ? formatWhen(h.endedAt) : 'now'}
      </span>
    ),
  },
  {
    key: 'by',
    header: 'Changed by',
    hideBelow: 'md',
    cell: (h) => <span className="tnum text-muted">{h.changedByPhone ?? 'system'}</span>,
  },
  {
    key: 'reason',
    header: 'Reason',
    hideBelow: 'lg',
    cell: (h) => <span className="block max-w-56 truncate text-muted" title={h.reason ?? undefined}>{h.reason ?? '—'}</span>,
  },
];

export function PlanHistoryCard({ history }: { history: SubscriptionHistoryEntry[] }) {
  return (
    <Card
      flush
      className="overflow-hidden"
      title="Plan history"
      subtitle="Append-only audit log — every plan change is recorded here.">
      <DataTable
        columns={historyColumns}
        rows={history}
        getRowId={(h) => h.id}
        empty={<EmptyState icon={<History />} title="No plan changes yet" />}
      />
    </Card>
  );
}
