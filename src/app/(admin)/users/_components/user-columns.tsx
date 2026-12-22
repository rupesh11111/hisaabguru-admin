'use client';

import Link from 'next/link';

import { Badge, Person, type Column } from '@/components/ui';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import type { UserListItem } from '@/lib/types';

import { roleBadge, STATUS_LABEL, STATUS_TONE } from '../_lib/tones';

const nf = new Intl.NumberFormat('en-IN');

export const userColumns: Column<UserListItem>[] = [
  {
    key: 'user',
    header: 'User',
    sortKey: 'name',
    cell: (u) => (
      <Link
        href={`/users/${u.id}`}
        onClick={(e) => e.stopPropagation()}
        className="group block max-w-64 hover:text-brand-deep">
        <Person
          name={u.name}
          billName={u.billName}
          photoUrl={u.photoUrl}
          sub={<span className="tnum group-hover:underline">{u.phoneNumber}</span>}
        />
      </Link>
    ),
  },
  {
    key: 'shop',
    header: 'Shop',
    hideBelow: 'md',
    cell: (u) =>
      u.primaryShop ? (
        <Link
          href={`/shops/${u.primaryShop.id}`}
          onClick={(e) => e.stopPropagation()}
          className="block max-w-44 truncate text-ink hover:text-brand-deep hover:underline">
          {u.primaryShop.shopName}
        </Link>
      ) : (
        <span className="text-muted">No shop</span>
      ),
  },
  {
    key: 'role',
    header: 'Role',
    width: 'w-28',
    hideBelow: 'sm',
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
    key: 'active',
    header: 'Last active',
    sortKey: 'active',
    hideBelow: 'md',
    width: 'w-32',
    cell: (u) =>
      u.lastActiveAt ? (
        <span className="whitespace-nowrap text-ink" title={fmtDateTime(u.lastActiveAt)}>
          {fmtRelative(u.lastActiveAt)}
        </span>
      ) : (
        <span className="text-muted" title="Not seen since this was first recorded">
          Never
        </span>
      ),
  },
  {
    key: 'expires',
    header: 'Expires',
    sortKey: 'expiry',
    hideBelow: 'xl',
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
    hideBelow: 'lg',
    width: 'w-20',
    cell: (u) => <span className="tnum font-semibold text-ink">{nf.format(u.shopsOwned)}</span>,
  },
  {
    key: 'memberships',
    header: 'Memberships',
    sortKey: 'memberships',
    align: 'right',
    hideBelow: 'xl',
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
