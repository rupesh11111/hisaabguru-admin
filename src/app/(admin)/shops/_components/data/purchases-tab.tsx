'use client';

import { DataTable, type Column } from '@/components/ui';
import { shopDataApi } from '@/lib/api';
import { rupees } from '@/lib/money';
import type { ShopPurchase } from '@/lib/types';
import { useCursorPages } from '@/lib/use-cursor-pages';

import { count, fmtDay, ListFooter, MODE_LABEL, Money, Toolbar } from './shared';

export function PurchasesTab({ shopId }: { shopId: string }) {
  const list = useCursorPages(
    `shop-purchases:${shopId}`,
    (cursor) => shopDataApi.purchases(shopId, {}, cursor),
    'Could not load purchases',
  );
  const s = list.summary;

  const columns: Column<ShopPurchase>[] = [
    { key: 'date', header: 'Date', cell: (p) => fmtDay(p.purchaseDate) },
    {
      key: 'supplier',
      header: 'Supplier',
      cell: (p) => p.supplier?.name ?? <span className="text-muted">No supplier</span>,
    },
    {
      key: 'invoice',
      header: 'Their bill no.',
      hideBelow: 'md',
      cell: (p) => (p.invoiceNo ? <span className="font-mono text-xs">{p.invoiceNo}</span> : '—'),
    },
    {
      key: 'items',
      header: 'Items',
      align: 'right',
      hideBelow: 'lg',
      cell: (p) => count(p.totalItems),
    },
    {
      key: 'paid',
      header: 'Paid',
      align: 'right',
      hideBelow: 'sm',
      cell: (p) => (
        <span>
          <Money value={p.amountPaid} />
          {p.paymentMode ? (
            <span className="ml-1 text-xs text-muted">
              {MODE_LABEL[p.paymentMode] ?? p.paymentMode}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      cell: (p) => (
        <span className="font-semibold">
          <Money value={p.totalAmount} />
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Toolbar summary={s ? `${count(s.count)} purchases · ${rupees(s.total)}` : null}>
        {null}
      </Toolbar>
      <DataTable
        columns={columns}
        rows={list.rows ?? []}
        getRowId={(p) => p.id}
        loading={list.loading}
        refreshing={list.refreshing}
        empty="No purchases yet."
      />
      <ListFooter list={list} />
    </div>
  );
}
