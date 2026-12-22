'use client';

import { useState } from 'react';

import { Badge, DataTable, FilterSelect, SearchInput, type Column } from '@/components/ui';
import { catalogOptionsApi, shopDataApi } from '@/lib/api';
import { fmtQty } from '@/lib/quantity';
import type { ShopItem } from '@/lib/types';
import { useCursorPages } from '@/lib/use-cursor-pages';
import { useFetch } from '@/lib/use-fetch';
import { useUrlSearch } from '@/lib/use-url-search';

import { ListFooter, Money, Toolbar } from './shared';

type Stock = 'all' | 'inStock' | 'low' | 'out';
const STOCK: Array<{ value: Stock; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'inStock', label: 'In stock' },
  { value: 'low', label: 'Running low' },
  { value: 'out', label: 'Out of stock' },
];

export function StockTab({ shopId }: { shopId: string }) {
  const [q, setQ] = useState('');
  const [search, setSearch] = useUrlSearch(q, setQ);
  const [stock, setStock] = useState<Stock>('all');
  // The small unit ("gram") comes from the unit list, so 0.78 kg reads "780 gram".
  const units = useFetch('catalog-units', () => catalogOptionsApi.list('UNIT', true));

  const query = { q, stock };
  const list = useCursorPages(
    `shop-stock:${shopId}:${JSON.stringify(query)}`,
    (cursor) => shopDataApi.inventory(shopId, query, cursor),
    'Could not load stock',
  );

  const columns: Column<ShopItem>[] = [
    {
      key: 'name',
      header: 'Item',
      cell: (i) => (
        <span className="flex flex-col">
          <span className="font-semibold">{i.name}</span>
          <span className="text-xs text-muted">{i.category}</span>
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      cell: (i) => (
        <span className="flex items-center justify-end gap-2">
          {i.stockQuantity <= 0 ? (
            <Badge tone="danger" label="Out" />
          ) : i.stockQuantity <= i.lowStockThreshold ? (
            <Badge tone="accent" label="Low" />
          ) : null}
          <span className="tnum">{fmtQty(i.stockQuantity, i.unit, units.data ?? [])}</span>
        </span>
      ),
    },
    {
      key: 'sell',
      header: 'Sells at',
      align: 'right',
      cell: (i) => <Money value={i.sellingPrice} />,
    },
    {
      key: 'buy',
      header: 'Bought at',
      align: 'right',
      hideBelow: 'md',
      cell: (i) => <Money value={i.buyingPrice} />,
    },
    {
      key: 'mrp',
      header: 'MRP',
      align: 'right',
      hideBelow: 'lg',
      cell: (i) => <Money value={i.mrp} />,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Item name or barcode" />
        <FilterSelect label="Stock" value={stock} options={STOCK} onChange={setStock} />
      </Toolbar>
      <DataTable
        columns={columns}
        rows={list.rows ?? []}
        getRowId={(i) => i.id}
        loading={list.loading}
        refreshing={list.refreshing}
        empty="No items match."
      />
      <ListFooter list={list} />
    </div>
  );
}
