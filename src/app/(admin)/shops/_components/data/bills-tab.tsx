'use client';

import { useState } from 'react';

import { Badge, DataTable, FilterSelect, SearchInput, type Column } from '@/components/ui';
import { shopDataApi } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { rupees } from '@/lib/money';
import type { ShopBill } from '@/lib/types';
import { useCursorPages } from '@/lib/use-cursor-pages';
import { useUrlSearch } from '@/lib/use-url-search';

import { BillPanel } from './bill-panel';
import { billNo, count, ListFooter, MODE_LABEL, Money, Toolbar } from './shared';

type Method = '' | 'CASH' | 'UPI' | 'CREDIT';
const METHODS: Array<{ value: Method; label: string }> = [
  { value: '', label: 'All' },
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CREDIT', label: 'Udhaar' },
];

export function BillsTab({ shopId }: { shopId: string }) {
  const [q, setQ] = useState('');
  const [search, setSearch] = useUrlSearch(q, setQ);
  const [method, setMethod] = useState<Method>('');
  const [day, setDay] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const query = { q, method, day };
  const list = useCursorPages(
    `shop-bills:${shopId}:${JSON.stringify(query)}`,
    (cursor) => shopDataApi.bills(shopId, query, cursor),
    'Could not load bills',
  );
  const s = list.summary;

  const columns: Column<ShopBill>[] = [
    {
      key: 'number',
      header: 'Bill',
      width: 'w-28',
      cell: (b) => (
        <span className="flex items-center gap-2">
          <span className="font-mono font-semibold">{billNo(b)}</span>
          {b.cancelledAt ? <Badge tone="danger" label="Radd" /> : null}
        </span>
      ),
    },
    { key: 'at', header: 'Date', cell: (b) => fmtDateTime(b.createdAt) },
    {
      key: 'customer',
      header: 'Customer',
      cell: (b) => b.customerName || <span className="text-muted">Walk-in</span>,
    },
    {
      key: 'method',
      header: 'Paid by',
      hideBelow: 'sm',
      cell: (b) => (
        <Badge
          tone={b.paymentMethod === 'CREDIT' ? 'accent' : 'neutral'}
          label={MODE_LABEL[b.paymentMethod] ?? b.paymentMethod}
        />
      ),
    },
    {
      key: 'items',
      header: 'Items',
      align: 'right',
      hideBelow: 'md',
      cell: (b) => count(b.totalItems),
    },
    {
      key: 'profit',
      header: 'Profit',
      align: 'right',
      hideBelow: 'lg',
      cell: (b) => <Money value={b.profit} />,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      cell: (b) => (
        <span className={b.cancelledAt ? 'text-muted line-through' : 'font-semibold'}>
          <Money value={b.total} />
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Toolbar
        summary={
          s ? (
            <>
              {count(s.count)} bills · {rupees(s.revenue)}
              {s.profit != null ? ` · profit ${rupees(s.profit)}` : ''}
            </>
          ) : null
        }>
        <SearchInput value={search} onChange={setSearch} placeholder="Bill no. or customer" />
        <FilterSelect label="Paid by" value={method} options={METHODS} onChange={setMethod} />
        <input
          type="date"
          aria-label="One day"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className="h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink shadow-sm"
        />
      </Toolbar>
      <DataTable
        columns={columns}
        rows={list.rows ?? []}
        getRowId={(b) => b.id}
        loading={list.loading}
        refreshing={list.refreshing}
        onRowClick={(b) => setOpen(b.id)}
        empty="No bills match."
      />
      <ListFooter list={list} />
      <BillPanel shopId={shopId} billId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
