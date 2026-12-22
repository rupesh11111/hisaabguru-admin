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
import type { ShopSupplier, ShopSupplierEntry } from '@/lib/types';
import { useCursorPages } from '@/lib/use-cursor-pages';
import { useUrlSearch } from '@/lib/use-url-search';

import { count, fmtDay, ListFooter, MODE_LABEL, Money, Toolbar } from './shared';

type Filter = 'all' | 'owed';
type Sort = 'name' | 'balance';

export function SuppliersTab({ shopId }: { shopId: string }) {
  const [q, setQ] = useState('');
  const [search, setSearch] = useUrlSearch(q, setQ);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('name');
  const [open, setOpen] = useState<ShopSupplier | null>(null);

  const query = { q, filter, sort };
  const list = useCursorPages(
    `shop-suppliers:${shopId}:${JSON.stringify(query)}`,
    (cursor) => shopDataApi.suppliers(shopId, query, cursor),
    'Could not load suppliers',
  );
  const s = list.summary;

  const columns: Column<ShopSupplier>[] = [
    {
      key: 'name',
      header: 'Supplier',
      cell: (r) => <span className="font-semibold">{r.name}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      cell: (r) =>
        r.phoneNumber ? (
          <span className="tnum">{r.phoneNumber}</span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'gstin',
      header: 'GSTIN',
      hideBelow: 'lg',
      cell: (r) => (r.gstin ? <span className="font-mono text-xs">{r.gstin}</span> : '—'),
    },
    {
      key: 'balance',
      header: 'Shop owes',
      align: 'right',
      cell: (r) =>
        r.balance > 0 ? (
          <span className="font-semibold">
            <Money value={r.balance} tone="danger" />
          </span>
        ) : (
          <span className="text-muted">{rupees(r.balance)}</span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Toolbar
        summary={
          s ? (
            <>
              {count(s.count)} suppliers · shop owes {rupees(s.owed)}
            </>
          ) : null
        }>
        <SearchInput value={search} onChange={setSearch} placeholder="Name or phone" />
        <FilterSelect
          label="Show"
          value={filter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'owed', label: 'Shop owes them' },
          ]}
          onChange={setFilter}
        />
        <FilterSelect
          label="Sort"
          value={sort}
          options={[
            { value: 'name', label: 'Name' },
            { value: 'balance', label: 'Highest owed' },
          ]}
          onChange={setSort}
        />
      </Toolbar>
      <DataTable
        columns={columns}
        rows={list.rows ?? []}
        getRowId={(r) => r.id}
        loading={list.loading}
        refreshing={list.refreshing}
        onRowClick={setOpen}
        empty="No suppliers match."
      />
      <ListFooter list={list} />
      <SidePanel
        open={open !== null}
        title={open?.name ?? ''}
        subtitle={open?.phoneNumber ?? undefined}
        onClose={() => setOpen(null)}>
        {open ? <SupplierKhata shopId={shopId} supplierId={open.id} /> : null}
      </SidePanel>
    </div>
  );
}

const KIND_LABEL: Record<ShopSupplierEntry['kind'], string> = {
  PURCHASE: 'Purchase',
  PAYMENT: 'Payment',
  RETURN: 'Sent back',
};

function SupplierKhata({ shopId, supplierId }: { shopId: string; supplierId: string }) {
  const list = useCursorPages(
    `shop-supplier-khata:${shopId}:${supplierId}`,
    (cursor) => shopDataApi.supplierKhata(shopId, supplierId, cursor),
    'Could not load the khata',
  );
  if (list.loading) return <Skeleton className="h-64" />;
  const s = list.summary;
  return (
    <div className="flex flex-col gap-4 text-sm">
      {s ? (
        <div className="rounded-lg bg-ground px-4 py-3">
          <p className="text-muted">Shop owes now</p>
          <p className="text-2xl font-black">
            <Money value={s.balance} tone={s.balance > 0 ? 'danger' : undefined} />
          </p>
        </div>
      ) : null}
      {list.rows && list.rows.length === 0 ? <p className="text-muted">No entries yet.</p> : null}
      <ul className="flex flex-col divide-y divide-line">
        {(list.rows ?? []).map((e) => (
          <li key={`${e.kind}:${e.id}`} className="flex items-start justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="font-semibold">
                {KIND_LABEL[e.kind]}
                {e.kind === 'RETURN' && e.itemName ? ` · ${e.itemName}` : ''}
              </p>
              <p className="text-xs text-muted">
                {fmtDay(e.at)}
                {e.paymentMode ? ` · ${MODE_LABEL[e.paymentMode] ?? e.paymentMode}` : ''}
                {e.kind === 'PURCHASE' && e.totalItems != null
                  ? ` · ${count(e.totalItems)} items`
                  : ''}
                {e.kind === 'PURCHASE' && e.paid ? ` · paid ${rupees(e.paid)}` : ''}
                {e.note ? ` · ${e.note}` : ''}
              </p>
            </div>
            <span className="shrink-0 font-semibold">
              <Money value={e.amount} tone={e.kind === 'PURCHASE' ? 'danger' : 'ok'} />
            </span>
          </li>
        ))}
      </ul>
      <ListFooter list={list} />
    </div>
  );
}
