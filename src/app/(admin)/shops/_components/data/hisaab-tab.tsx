'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';

import { Card, DataTable, Skeleton, type Column } from '@/components/ui';
import { shopDataApi } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { rupees } from '@/lib/money';
import type { CashBook, DayBookEntry, ShopExpense } from '@/lib/types';
import { useCursorPages } from '@/lib/use-cursor-pages';

import { fmtDay, ListFooter, MODE_LABEL, Money, Toolbar } from './shared';

const KIND_LABEL: Record<DayBookEntry['kind'], string> = {
  SALE: 'Sale',
  RETURN: 'Return',
  REPAYMENT: 'Udhaar paid back',
  PURCHASE: 'Purchase',
  SUPPLIER_PAYMENT: 'Paid supplier',
  EXPENSE: 'Expense',
  CASH_IN: 'Cash put in',
  CASH_OUT: 'Cash taken out',
};

/** One day's book and galla (blank date = the shop's today), then every expense below. */
export function HisaabTab({ shopId }: { shopId: string }) {
  const [date, setDate] = useState('');
  const day = useCursorPages(
    `shop-daybook:${shopId}:${date}`,
    (cursor) => shopDataApi.dayBook(shopId, { date }, cursor),
    'Could not load the day book',
  );
  const s = day.summary;

  const columns: Column<DayBookEntry>[] = [
    {
      key: 'at',
      header: 'Time',
      width: 'w-44',
      cell: (e) => fmtDateTime(e.at),
    },
    {
      key: 'what',
      header: 'What',
      cell: (e) => (
        <span className="flex flex-col">
          <span className="font-semibold">{KIND_LABEL[e.kind] ?? e.kind}</span>
          <span className="text-xs text-muted">
            {[e.party, e.category, e.mode ? (MODE_LABEL[e.mode] ?? e.mode) : null, e.note]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cell: (e) => <Money value={e.amount} />,
    },
    {
      key: 'cash',
      header: 'Galla',
      align: 'right',
      hideBelow: 'sm',
      cell: (e) =>
        e.cashEffect === 0 ? (
          <span className="text-muted">—</span>
        ) : (
          <Money value={e.cashEffect} tone={e.cashEffect > 0 ? 'ok' : 'danger'} />
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Toolbar
          summary={
            s ? (
              <>
                Sales on {fmtDay(s.date)}: {rupees(s.sales)}
              </>
            ) : null
          }>
          <input
            type="date"
            aria-label="Day"
            value={date || s?.date || ''}
            onChange={(e) => setDate(e.target.value)}
            className="h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink shadow-sm"
          />
        </Toolbar>
        {s ? <Galla book={s.cashBook} /> : day.loading ? <Skeleton className="h-32" /> : null}
        <DataTable
          columns={columns}
          rows={day.rows ?? []}
          getRowId={(e) => `${e.kind}:${e.id}`}
          loading={day.loading}
          refreshing={day.refreshing}
          empty="Nothing written on this day."
        />
        <ListFooter list={day} />
      </div>
      <Expenses shopId={shopId} />
    </div>
  );
}

function Galla({ book }: { book: CashBook }) {
  return (
    <Card title="Galla (cash)">
      <div className="grid gap-4 text-sm sm:grid-cols-4">
        <Figure label={book.hasAnchor ? 'Opening' : 'Opening (no count yet)'}>
          <Money value={book.opening} />
        </Figure>
        <Figure label="Came in">
          <Money value={book.flow.in.total} tone="ok" />
        </Figure>
        <Figure label="Went out">
          <Money value={book.flow.out.total} tone="danger" />
        </Figure>
        <Figure label="Should be">
          <Money value={book.expectedClosing} />
        </Figure>
      </div>
      {book.counted != null ? (
        <p className="mt-3 text-sm">
          Counted <Money value={book.counted} />
          {book.difference ? (
            <>
              {' '}
              · difference{' '}
              <Money value={book.difference} tone={book.difference < 0 ? 'danger' : 'ok'} />
            </>
          ) : (
            ' · matches'
          )}
          {book.closingNote ? <span className="text-muted"> · {book.closingNote}</span> : null}
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">The galla was not counted on this day.</p>
      )}
    </Card>
  );
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <p className="text-lg font-black">{children}</p>
    </div>
  );
}

function Expenses({ shopId }: { shopId: string }) {
  const list = useCursorPages(
    `shop-expenses:${shopId}`,
    (cursor) => shopDataApi.expenses(shopId, {}, cursor),
    'Could not load expenses',
  );
  const s = list.summary;
  const columns: Column<ShopExpense>[] = [
    { key: 'on', header: 'Date', cell: (e) => fmtDay(e.spentOn) },
    {
      key: 'what',
      header: 'Kharcha',
      cell: (e) => (
        <span className="flex flex-col">
          <span className="font-semibold">{e.category}</span>
          {e.note ? <span className="text-xs text-muted">{e.note}</span> : null}
        </span>
      ),
    },
    {
      key: 'mode',
      header: 'Paid by',
      hideBelow: 'sm',
      cell: (e) => MODE_LABEL[e.paymentMode] ?? e.paymentMode,
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cell: (e) => <Money value={e.amount} />,
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <Toolbar
        summary={
          s ? (
            <>
              {fmtDay(s.from)} – {fmtDay(s.to)}: {rupees(s.total)}
            </>
          ) : null
        }>
        <h3 className="font-bold text-ink">Kharche (expenses)</h3>
      </Toolbar>
      <DataTable
        columns={columns}
        rows={list.rows ?? []}
        getRowId={(e) => e.id}
        loading={list.loading}
        refreshing={list.refreshing}
        empty="No expenses in this period."
      />
      <ListFooter list={list} />
    </div>
  );
}
