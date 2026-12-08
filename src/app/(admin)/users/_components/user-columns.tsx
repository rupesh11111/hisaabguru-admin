'use client';

import Link from 'next/link';

import { Badge, type Column } from '@/components/ui';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import type { UserListItem } from '@/lib/types';

import { roleBadge, STATUS_LABEL, STATUS_TONE } from '../_lib/tones';

const nf = new Intl.NumberFormat('en-IN');

export const userColumns: Column<UserListItem>[] = [
  {
    key: 'phone',
    header: 'Phone',
    sortKey: 'phone',
    cell: (u) => (
      <Link
        href={`/users/${u.id}`}
        onClick={(e) => e.stopPropagation()}
        className="tnum font-semibold text-ink hover:text-brand-deep hover:underline">
        {u.phoneNumber}
      </Link>
    ),
  },
  {
    key: 'role',
    header: 'Role',
    width: 'w-32',
    cell: (u) => <Badge {...roleBadge(u.platformRole)} />,
  },
  {
    key: 'plan',
    header: 'Plan',
    cell: (u) => (
      <span className="flex items-center gap-2">
        <span className="font-semibold text-ink">{u.subscriptionTier}</span>
        <Badge
          dot
          label={STATUS_LABEL[u.subscriptionStatus] ?? u.subscriptionStatus}
          tone={STATUS_TONE[u.subscriptionStatus] ?? 'neutral'}
        />
      </span>
    ),
  },
  {
    key: 'expires',
    header: 'Expires',
    sortKey: 'expiry',
    hideBelow: 'lg',
    width: 'w-32',
    cell: (u) =>
      u.subscriptionExpiresAt ? (
        <span className="whitespace-nowrap text-muted" title={fmtDateTime(u.subscriptionExpiresAt)}>
          {fmtRelative(u.subscriptionExpiresAt)}
        </span>
      ) : (
        <span className="text-muted">Lifetime</span>
      ),
  },
  {
    key: 'shops',
    header: 'Shops',
    sortKey: 'shops',
    align: 'right',
    width: 'w-20',
    cell: (u) => <span className="tnum font-semibold text-ink">{nf.format(u.shopsOwned)}</span>,
  },
  {
    key: 'memberships',
    header: 'Memberships',
    sortKey: 'memberships',
    align: 'right',
    hideBelow: 'md',
    width: 'w-28',
    cell: (u) => <span className="tnum text-muted">{nf.format(u.memberships)}</span>,
  },
  {
    key: 'joined',
    header: 'Joined',
    sortKey: 'newest',
    hideBelow: 'lg',
    width: 'w-32',
    cell: (u) => (
      <span className="whitespace-nowrap text-muted" title={fmtDateTime(u.createdAt)}>
        {fmtRelative(u.createdAt)}
      </span>
    ),
  },
];
