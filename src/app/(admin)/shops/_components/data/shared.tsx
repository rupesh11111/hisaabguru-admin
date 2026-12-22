'use client';

import { Eye } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button, ErrorNote } from '@/components/ui';
import { rupees } from '@/lib/money';
import type { ShopMoney } from '@/lib/types';

/** Said once on every tab: nothing here changes the shop, and opening it is on record. */
export function ReadOnlyNote() {
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted">
      <Eye className="size-3.5" />
      Read-only. Opening this is logged.
    </p>
  );
}

/** A tab's filter row on the left, its totals on the right. */
export function Toolbar({ children, summary }: { children: ReactNode; summary?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      {summary ? <div className="text-sm text-muted">{summary}</div> : null}
    </div>
  );
}

/** The paged list's error and "Load more", under its table. */
export function ListFooter({
  list,
}: {
  list: {
    error: string | null;
    hasMore: boolean;
    loadingMore: boolean;
    loadMore: () => Promise<void>;
  };
}) {
  return (
    <>
      {list.error ? <ErrorNote message={list.error} /> : null}
      {list.hasMore ? (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            loading={list.loadingMore}
            onClick={() => void list.loadMore()}>
            Load more
          </Button>
        </div>
      ) : null}
    </>
  );
}

/** Shop money (rupees from the API), red when `owed` says it is money owed. */
export function Money({
  value,
  tone,
}: {
  value: ShopMoney | null | undefined;
  tone?: 'danger' | 'ok';
}) {
  const colour = tone === 'danger' ? 'text-danger' : tone === 'ok' ? 'text-brand-deep' : '';
  return <span className={`tnum ${colour}`}>{rupees(value)}</span>;
}

const DAY = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });

/** A shop-local `YYYY-MM-DD` or a timestamp, as a date only. */
export function fmtDay(value: string | null | undefined): string {
  if (!value) return '—';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : DAY.format(d);
}

/** Today in the browser's calendar, as the date input wants it. */
export function todayKey(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** A bill's number as printed: "12", or "B-12" where the shop shares its GSTIN (API `billNo`). */
export function billNo(doc: { numberPrefix?: string | null; number: number }): string {
  return doc.numberPrefix ? `${doc.numberPrefix}-${doc.number}` : String(doc.number);
}

export const MODE_LABEL: Record<string, string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  CREDIT: 'Udhaar',
};

const nf = new Intl.NumberFormat('en-IN');
export const count = (n: number) => nf.format(n);
