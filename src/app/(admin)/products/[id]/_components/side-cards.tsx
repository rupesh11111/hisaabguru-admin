'use client';

import { History, Store } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';

import { Badge, Button, Card, EmptyState, useToast } from '@/components/ui';
import { adminApi } from '@/lib/api';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import { fmtQty } from '@/lib/quantity';
import type { CatalogOption, ProductCorrection, ProductDetail } from '@/lib/types';

import { SOURCE_LABEL, productStatus } from './form';

const nf = new Intl.NumberFormat('en-IN');

// The side column is narrow, and DataTable keeps a 44rem minimum width for list pages,
// so these lists render as compact rows rather than a horizontally scrolling table.

/** The record's provenance and reach at a glance. */
export function FactsCard({
  product,
  stockedCount,
}: {
  product: ProductDetail;
  stockedCount: number;
}) {
  return (
    <Card title="Facts">
      <dl className="flex flex-col gap-3 text-sm">
        <Fact label="Status">
          <Badge dot {...productStatus(product)} />
        </Fact>
        <Fact label="Source">{SOURCE_LABEL[product.source] ?? product.source}</Fact>
        <Fact label="Created by">
          {product.createdByShopId ? (
            <Link
              href={`/shops/${product.createdByShopId}`}
              className="font-semibold text-ink hover:text-brand-deep hover:underline">
              View shop
            </Link>
          ) : (
            (SOURCE_LABEL[product.source] ?? product.source)
          )}
        </Fact>
        <Fact label="Verified at">
          <span className="tnum">
            {product.verifiedAt ? fmtDateTime(product.verifiedAt) : '—'}
          </span>
        </Fact>
        <Fact label="Shops stocking">
          <span className="tnum font-semibold">{nf.format(stockedCount)}</span>
        </Fact>
        <Fact label="Consensus">
          {product.consensusShops > 0 ? (
            <span className="text-right">
              <span className="tnum font-semibold">{product.consensusShops}</span> shop
              {product.consensusShops === 1 ? '' : 's'} agree
              {product.consensusName ? (
                <span className="block text-xs text-muted">
                  &quot;{product.consensusName}&quot;
                </span>
              ) : null}
            </span>
          ) : (
            '—'
          )}
        </Fact>
        <div className="border-t border-line" />
        <Fact label="Created">
          <span className="tnum">{fmtDateTime(product.createdAt)}</span>
        </Fact>
        <Fact label="Updated">
          <span className="tnum" title={fmtDateTime(product.updatedAt)}>
            {fmtRelative(product.updatedAt)}
          </span>
        </Fact>
        <Fact label="Archived">
          <span className="tnum">
            {product.archivedAt ? fmtDateTime(product.archivedAt) : 'No'}
          </span>
        </Fact>
        <Fact label="Product ID">
          <span className="block truncate font-mono text-xs" title={product.id}>
            {product.id}
          </span>
        </Fact>
      </dl>
      {!product.mergedIntoId ? (
        <p className="mt-4 rounded-lg bg-ground px-3 py-2 text-xs text-muted">
          Archive hides a product but keeps its barcodes claimed, so a scan never creates a
          duplicate. Merge folds a duplicate into the product it duplicates.
          {product.archivedAt ? null : ' Permanent delete is available after archiving.'}
        </p>
      ) : null}
    </Card>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="min-w-0 text-right text-ink">{children}</dd>
    </div>
  );
}

/** Same cap as the API's `assertProductPhotoRoom`. */
const MAX_PRODUCT_PHOTOS = 8;

export function StockedByCard({
  productId,
  stockedBy,
  productPhotoCount,
  onPhotoCopied,
  units,
}: {
  productId: string;
  stockedBy: ProductDetail['stockedBy'];
  /** The unit list, to read a loose stock as "49 kg 220 gram". */
  units: CatalogOption[];
  productPhotoCount: number;
  onPhotoCopied: (updated: ProductDetail) => void;
}) {
  const toast = useToast();
  const [copying, setCopying] = useState<string | null>(null);
  const full = productPhotoCount >= MAX_PRODUCT_PHOTOS;

  const copy = async (url: string, shopName: string) => {
    setCopying(url);
    try {
      onPhotoCopied(await adminApi.addProductPhotoFromShop(productId, url));
      toast.success(`${shopName}'s photo now shows in every shop.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not copy the photo');
    } finally {
      setCopying(null);
    }
  };

  return (
    <Card flush title="Stocked by" subtitle={`${nf.format(stockedBy.length)} shop(s)`}>
      {stockedBy.length === 0 ? (
        <EmptyState
          icon={<Store />}
          title="Zero shops"
          description="New product, or every shop has archived it."
        />
      ) : (
        <ul className="max-h-96 divide-y divide-line overflow-y-auto">
          {stockedBy.map((s) => {
            const customised = [
              s.nameCustomized && 'name',
              s.categoryCustomized && 'category',
              s.unitCustomized && 'unit',
            ].filter(Boolean);
            return (
              <li key={s.shopId} className="flex items-start justify-between gap-3 px-5 py-3">
                <span className="min-w-0">
                  <Link
                    href={`/shops/${s.shopId}`}
                    className="block truncate text-sm font-semibold text-ink hover:text-brand-deep hover:underline">
                    {s.shopName}
                  </Link>
                  <span className="block truncate text-xs text-muted">
                    {s.city}
                    {s.name ? ` · "${s.name}"` : ''}
                  </span>
                  {customised.length > 0 ? (
                    <span className="mt-1 block text-[11px] text-accent-deep">
                      Customised {customised.join(', ')}
                    </span>
                  ) : null}
                  {(s.imageUrls ?? []).length > 0 ? (
                    <span className="mt-2 flex flex-wrap gap-2">
                      {s.imageUrls.map((url) => (
                        <span key={url} className="flex flex-col items-start gap-1">
                          {/* eslint-disable-next-line @next/next/no-img-element -- next/image needs build-time remotePatterns; see product-photos.tsx. */}
                          <img
                            src={url}
                            alt={`${s.shopName}'s photo`}
                            className="size-16 rounded-md border border-line object-cover"
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={copying === url}
                            disabled={full || (copying !== null && copying !== url)}
                            title={full ? 'This product already has 8 photos' : undefined}
                            onClick={() => void copy(url, s.shopName)}>
                            Use for every shop
                          </Button>
                        </span>
                      ))}
                    </span>
                  ) : null}
                </span>
                <span className="tnum shrink-0 text-right text-sm text-muted">
                  <span className="font-semibold text-ink">
                    {fmtQty(s.stockQuantity, s.unit, units)}
                  </span>
                  <span className="block text-[11px]">in stock</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export function CorrectionsCard({ corrections }: { corrections: ProductCorrection[] }) {
  return (
    <Card
      flush
      title={`Correction history (${corrections.length})`}
      subtitle="What changed, who changed it, and how many shops it reached.">
      {corrections.length === 0 ? (
        <EmptyState
          icon={<History />}
          title="No corrections yet"
          description="Every saved change to name, category or unit is recorded here."
        />
      ) : (
        <ul className="max-h-[32rem] divide-y divide-line overflow-y-auto">
          {corrections.map((c) => (
            <li key={c.id} className="flex flex-col gap-1.5 px-5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span className="tnum" title={fmtDateTime(c.createdAt)}>
                  {fmtDateTime(c.createdAt)}
                </span>
                <span className="tnum flex items-center gap-1.5">
                  {c.correctedByPhone ?? 'system'}
                  {c.forced ? <Badge label="forced" tone="danger" /> : null}
                </span>
              </div>
              {c.changedFields.map((f) => (
                <div key={f} className="text-xs">
                  <span className="text-muted">{f}: </span>
                  <span className="line-through opacity-60">{String(c.before[f] ?? '')}</span>{' '}
                  → <span className="font-semibold text-ink">{String(c.after[f] ?? '')}</span>
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted">{c.reason ?? 'No reason given'}</span>
                <span className="tnum text-muted">
                  {c.propagatedCount} updated
                  {c.skippedCount > 0 ? ` · ${c.skippedCount} skipped` : ''}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
