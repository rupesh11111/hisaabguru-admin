'use client';

import Link from 'next/link';

import { Badge, type Column } from '@/components/ui';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import type { ShopListItem } from '@/lib/types';

const nf = new Intl.NumberFormat('en-IN');

const count = (n: number) => <span className="tnum font-semibold text-ink">{nf.format(n)}</span>;

export const shopColumns: Column<ShopListItem>[] = [
  {
    key: 'shop',
    header: 'Shop',
    sortKey: 'name',
    cell: (s) => (
      <span className="block min-w-0">
        <span className="flex items-center gap-2">
          <Link
            href={`/shops/${s.id}`}
            onClick={(e) => e.stopPropagation()}
            className="truncate font-semibold text-ink hover:text-brand-deep hover:underline">
            {s.shopName}
          </Link>
          {s.bills === 0 ? <Badge label="No bills yet" /> : null}
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted">
          {[s.shopType?.label, s.city].filter(Boolean).join(' · ') || '—'}
        </span>
      </span>
    ),
  },
  {
    key: 'owner',
    header: 'Owner',
    hideBelow: 'md',
    cell: (s) => (
      <span className="block max-w-52">
        {/* The account's own name first; the shop's ownerName is what its bills print. */}
        <span className="block truncate text-ink">{s.owner?.name?.trim() || s.ownerName}</span>
        {s.owner ? (
          <Link
            href={`/users/${s.owner.id}`}
            onClick={(e) => e.stopPropagation()}
            className="tnum block truncate text-xs text-muted hover:text-brand-deep hover:underline">
            {s.owner.phoneNumber}
          </Link>
        ) : (
          <span className="block text-xs text-muted">No owner account</span>
        )}
      </span>
    ),
  },
  {
    key: 'lastBill',
    header: 'Last bill',
    hideBelow: 'lg',
    width: 'w-32',
    cell: (s) =>
      s.lastBillAt ? (
        <span className="whitespace-nowrap text-ink" title={fmtDateTime(s.lastBillAt)}>
          {fmtRelative(s.lastBillAt)}
        </span>
      ) : (
        <span className="text-muted">—</span>
      ),
  },
  {
    key: 'members',
    header: 'Members',
    sortKey: 'members',
    align: 'right',
    width: 'w-24',
    hideBelow: 'sm',
    cell: (s) => count(s.members),
  },
  {
    key: 'items',
    header: 'Items',
    sortKey: 'items',
    align: 'right',
    width: 'w-24',
    cell: (s) => count(s.items),
  },
  {
    key: 'bills',
    header: 'Bills',
    sortKey: 'bills',
    align: 'right',
    width: 'w-24',
    cell: (s) => count(s.bills),
  },
  {
    key: 'created',
    header: 'Joined',
    sortKey: 'newest',
    hideBelow: 'lg',
    width: 'w-32',
    cell: (s) => (
      <span className="whitespace-nowrap text-muted" title={fmtDateTime(s.createdAt)}>
        {fmtRelative(s.createdAt)}
      </span>
    ),
  },
];
