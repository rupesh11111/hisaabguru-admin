'use client';

import { Ban } from 'lucide-react';
import Link from 'next/link';

import { Badge, Button, type BadgeTone, type Column } from '@/components/ui';
import type { AdminReferral, ReferralStatus } from '@/lib/api';
import { fmtDateTime, fmtRelative } from '@/lib/format';

export const STATUS: Record<ReferralStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Pending', tone: 'accent' },
  REWARDED: { label: 'Rewarded', tone: 'ok' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

const stop = (e: React.MouseEvent) => e.stopPropagation();

export function referralColumns(onReject: (r: AdminReferral) => void): Column<AdminReferral>[] {
  return [
    {
      key: 'referrer',
      header: 'Referrer',
      cell: (r) => (
        <span className="block">
          <Link
            href={`/users/${r.referrer.id}`}
            onClick={stop}
            className="tnum font-semibold text-ink hover:text-brand-deep hover:underline">
            {r.referrer.phoneNumber}
          </Link>
          <span className="tnum mt-0.5 block font-mono text-xs text-muted">
            {r.code} · {r.source === 'LINK' ? 'Link' : 'Manual'}
          </span>
        </span>
      ),
    },
    {
      key: 'referee',
      header: 'New shopkeeper',
      cell: (r) => (
        <span className="block">
          <Link
            href={`/users/${r.referee.id}`}
            onClick={stop}
            className="tnum text-ink hover:text-brand-deep hover:underline">
            {r.referee.phoneNumber}
          </Link>
          <span className="mt-0.5 block text-xs text-muted" title={fmtDateTime(r.referee.createdAt)}>
            Joined {fmtRelative(r.referee.createdAt)}
          </span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: 'w-40',
      cell: (r) => (
        <span className="flex flex-col items-start gap-1">
          <Badge dot {...STATUS[r.status]} />
          {r.status === 'REWARDED' && !r.referrerRewarded ? (
            <span className="text-[11px] text-muted">Referrer cap reached</span>
          ) : null}
          {r.rejectReason ? (
            <span className="max-w-48 truncate text-[11px] text-muted" title={r.rejectReason}>
              {r.rejectReason}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'days',
      header: 'Active days',
      align: 'right',
      width: 'w-28',
      cell: (r) => <span className="tnum font-semibold text-ink">{r.activeDays}</span>,
    },
    {
      key: 'claimed',
      header: 'Claimed',
      sortKey: 'claimed',
      hideBelow: 'md',
      cell: (r) => (
        <span className="whitespace-nowrap text-muted" title={fmtDateTime(r.claimedAt)}>
          {fmtRelative(r.claimedAt)}
        </span>
      ),
    },
    {
      key: 'window',
      header: 'Window ends',
      sortKey: 'window',
      hideBelow: 'lg',
      cell: (r) => (
        <span className="whitespace-nowrap text-muted" title={fmtDateTime(r.windowEndsAt)}>
          {fmtDateTime(r.windowEndsAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      width: 'w-24',
      cell: (r) =>
        r.status === 'PENDING' ? (
          <Button
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger-tint hover:text-danger"
            onClick={(e) => {
              e.stopPropagation();
              onReject(r);
            }}>
            <Ban />
            Reject
          </Button>
        ) : null,
    },
  ];
}
