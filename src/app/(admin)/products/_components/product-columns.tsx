'use client';

import { ImageOff, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';

import { Badge, type Column } from '@/components/ui';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import { PRODUCT_SOURCE_LABEL, PRODUCT_STATUS } from '@/lib/product-labels';
import type { ProductListPage } from '@/lib/types';

import { RowActions, type RowAction } from './row-actions';

export type ProductRow = ProductListPage['items'][number];

const STATUS = PRODUCT_STATUS;
const SOURCE_LABEL = PRODUCT_SOURCE_LABEL;

const nf = new Intl.NumberFormat('en-IN');

export function productColumns(onAction: (action: RowAction, row: ProductRow) => void): Column<ProductRow>[] {
  return [
    {
      key: 'product',
      header: 'Product',
      sortKey: 'name',
      cell: (p) => (
        <div className="flex min-w-0 items-center gap-3">
          {p.imageUrl ? (
            // Plain <img>: provider CDN hosts are open-ended (see CLAUDE.md).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.imageUrl}
              alt=""
              loading="lazy"
              className="size-10 shrink-0 rounded-lg border border-line bg-ground object-cover"
            />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-dashed border-line text-muted/60">
              <ImageOff className="size-4" />
            </span>
          )}
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <Link
                href={`/products/${p.id}`}
                onClick={(e) => e.stopPropagation()}
                className="truncate font-semibold text-ink hover:text-brand-deep hover:underline">
                {p.name}
              </Link>
              {p.mergedIntoId ? (
                <Badge label="Merged" />
              ) : p.archivedAt ? (
                <Badge label="Archived" tone="danger" />
              ) : null}
            </span>
            <span className="tnum mt-0.5 block truncate font-mono text-xs text-muted">
              {p.barcodes.length === 0
                ? 'No barcode'
                : `${p.barcodes[0]}${p.barcodes.length > 1 ? `  +${p.barcodes.length - 1}` : ''}`}
            </span>
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: 'w-32',
      cell: (p) => (
        <span className="flex flex-col items-start gap-1">
          <Badge dot {...STATUS[p.verification]} />
          {p.consensusShops >= 3 ? (
            <span className="text-[11px] text-muted">{p.consensusShops} shops agree</span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'source',
      header: 'Created by',
      hideBelow: 'md',
      cell: (p) =>
        p.createdByShop ? (
          <Link
            href={`/shops/${p.createdByShop.id}`}
            onClick={(e) => e.stopPropagation()}
            className="block max-w-44 truncate text-ink hover:text-brand-deep hover:underline">
            {p.createdByShop.shopName}
          </Link>
        ) : (
          <span className="text-muted">{SOURCE_LABEL[p.source] ?? p.source}</span>
        ),
    },
    {
      key: 'category',
      header: 'Category',
      hideBelow: 'lg',
      cell: (p) => (
        <span className="block max-w-44">
          <span className="block truncate text-ink">{p.category}</span>
          <span className="block truncate text-xs text-muted">
            {p.unit}
            {p.packSize ? ` · ${p.packSize}` : ''}
          </span>
        </span>
      ),
    },
    {
      key: 'shops',
      header: 'Shops',
      sortKey: 'shops',
      align: 'right',
      width: 'w-20',
      cell: (p) => <span className="tnum font-semibold text-ink">{nf.format(p.shopsStockingCount)}</span>,
    },
    {
      key: 'updated',
      header: 'Updated',
      sortKey: 'updated',
      hideBelow: 'lg',
      width: 'w-32',
      cell: (p) => (
        <span className="whitespace-nowrap text-muted" title={fmtDateTime(p.updatedAt)}>
          {fmtRelative(p.updatedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      width: 'w-12',
      cell: (p) => (
        <RowActions
          row={p}
          onAction={onAction}
          trigger={
            <span className="flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-ground hover:text-ink">
              <MoreHorizontal className="size-4" />
            </span>
          }
        />
      ),
    },
  ];
}
