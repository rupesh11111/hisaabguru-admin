'use client';

import { useState } from 'react';

import {
  DataTable,
  FilterSelect,
  SearchInput,
  SidePanel,
  Skeleton,
  type Column,
} from '@/components/ui';
import { shopDataApi } from '@/lib/api';
import { rupees } from '@/lib/money';
import type { ShopCustomer } from '@/lib/types';
import { useCursorPages } from '@/lib/use-cursor-pages';
import { useUrlSearch } from '@/lib/use-url-search';

import { count, fmtDay, ListFooter, MODE_LABEL, Money, Toolbar } from './shared';

type Filter = 'all' | 'due';
type Sort = 'name' | 'balance';

export function CustomersTab({ shopId }: { shopId: string }) {
  const [q, setQ] = useState('');
  const [search, setSearch] = useUrlSearch(q, setQ);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('name');
  const [open, setOpen] = useState<ShopCustomer | null>(null);

  const query = { q, filter, sort };
  const list = useCursorPages(
    `shop-customers:${shopId}:${JSON.stringify(query)}`,
    (cursor) => shopDataApi.customers(shopId, query, cursor),
    'Could not load customers',
  );
  const s = list.summary;

  const columns: Column<ShopCustomer>[] = [
    {
      key: 'name',
      header: 'Customer',
      cell: (c) => <span className="font-semibold">{c.name}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      cell: (c) =>
        c.phoneNumber ? (
          <span className="tnum">{c.phoneNumber}</span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'gstin',
      header: 'GSTIN',
      hideBelow: 'lg',
      cell: (c) => (c.gstin ? <span className="font-mono text-xs">{c.gstin}</span> : '—'),
    },
    {
      key: 'since',
      header: 'Added',
      hideBelow: 'md',
      cell: (c) => fmtDay(c.createdAt),
    },
    {
      key: 'balance',
      header: 'Udhaar',
      align: 'right',
      cell: (c) =>
        c.outstandingBalance > 0 ? (
          <span className="font-semibold">
            <Money value={c.outstandingBalance} tone="danger" />
          </span>
        ) : (
          <span className="text-muted">{rupees(c.outstandingBalance)}</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Toolbar
        summary={
          s ? (
            <>
              {count(s.count)} customers · {count(s.dueCount)} owe {rupees(s.outstanding)}
            </>
          ) : null
        }>
        <SearchInput value={search} onChange={setSearch} placeholder="Name or phone" />
        <FilterSelect
          label="Show"
          value={filter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'due', label: 'Owe money' },
          ]}
          onChange={setFilter}
        />
        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: 'name', label: 'Name' },
            { value: 'balance', label: 'Highest udhaar' },
          ]}
          onChange={setSort}
        />
      </Toolbar>
      <DataTable
        columns={columns}
        rows={list.rows ?? []}
        getRowId={(c) => c.id}
        loading={list.loading}
        refreshing={list.refreshing}
        onRowClick={setOpen}
        empty="No customers match."
      />
      <ListFooter list={list} />
      <SidePanel
        open={open !== null}
        title={open?.name ?? ''}
        subtitle={open?.phoneNumber ?? undefined}
        onClose={() => setOpen(null)}>
        {open ? <CustomerKhata shopId={shopId} customerId={open.id} /> : null}
      </SidePanel>
    </div>
  );
}

function CustomerKhata({ shopId, customerId }: { shopId: string; customerId: string }) {
  const list = useCursorPages(
    `shop-khata:${shopId}:${customerId}`,
    (cursor) => shopDataApi.customerKhata(shopId, customerId, cursor),
    'Could not load the khata',
  );
  if (list.loading) return <Skeleton className="h-64" />;
  const s = list.summary;
  return (
    <div className="flex flex-col gap-4 text-sm">
      {s ? (
        <div className="rounded-lg bg-ground px-4 py-3">
          <p className="text-muted">Udhaar now</p>
          <p className="text-2xl font-black">
            <Money
              value={s.outstandingBalance}
              tone={s.outstandingBalance > 0 ? 'danger' : undefined}
            />
          </p>
          <p className="text-xs text-muted">{count(s.entries)} entries</p>
        </div>
      ) : null}
      {list.rows && list.rows.length === 0 ? <p className="text-muted">No entries yet.</p> : null}
      <ul className="flex flex-col divide-y divide-line">
        {(list.rows ?? []).map((e) => {
          const given = e.type === 'CREDIT_GIVEN';
          return (
            <li key={e.id} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-semibold">{given ? 'Udhaar given' : 'Paid back'}</p>
                <p className="text-xs text-muted">
                  {fmtDay(e.entryDate)}
                  {e.paymentMode ? ` · ${MODE_LABEL[e.paymentMode] ?? e.paymentMode}` : ''}
                  {e.notes ? ` · ${e.notes}` : ''}
                </p>
              </div>
              <span className="shrink-0 font-semibold">
                <Money value={e.amount} tone={given ? 'danger' : 'ok'} />
              </span>
            </li>
          );
        })}
      </ul>
      <ListFooter list={list} />
    </div>
  );
}
