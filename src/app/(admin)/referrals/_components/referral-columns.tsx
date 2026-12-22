'use client';

import { Ban } from 'lucide-react';
import Link from 'next/link';

import { Badge, Button, Person, type BadgeTone, type Column } from '@/components/ui';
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
        <Link
          href={`/users/${r.referrer.id}`}
          onClick={stop}
          className="group block max-w-64 hover:text-brand-deep">
          <Person
            name={r.referrer.name}
            sub={
              <span className="tnum">
                <span className="group-hover:underline">{r.referrer.phoneNumber}</span> ·{' '}
                <span className="font-mono">{r.code}</span> · {r.source === 'LINK' ? 'Link' : 'Manual'}
              </span>
            }
          />
        </Link>
      ),
    },
    {
      key: 'referee',
      header: 'New shopkeeper',
      cell: (r) => (
        <Link
          href={`/users/${r.referee.id}`}
          onClick={stop}
          className="group block max-w-64 hover:text-brand-deep">
          <Person
            name={r.referee.name}
            sub={
              <span className="tnum" title={fmtDateTime(r.referee.createdAt)}>
                <span className="group-hover:underline">{r.referee.phoneNumber}</span> · joined{' '}
                {fmtRelative(r.referee.createdAt)}
              </span>
            }
          />
        </Link>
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
