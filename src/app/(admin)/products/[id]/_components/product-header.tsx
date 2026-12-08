'use client';

import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCircle2,
  GitMerge,
  ImageOff,
  MoreHorizontal,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';

import { Badge, Button, DropdownMenu, PageHeader, type MenuItem } from '@/components/ui';
import { fmtRelative } from '@/lib/format';
import type { ProductDetail } from '@/lib/types';

import { SOURCE_LABEL, productStatus } from './form';

export type HeaderAction = 'approve' | 'reject' | 'archive' | 'restore' | 'merge' | 'delete';

export function ProductHeader({
  product,
  isNew,
  name,
  dirty,
  busy,
  saving,
  onAction,
  onCreate,
}: {
  product: ProductDetail | null;
  isNew: boolean;
  /** The form's name, so the title follows typing. */
  name: string;
  dirty: boolean;
  /** Which header action is in flight, if any. */
  busy: HeaderAction | null;
  saving: boolean;
  onAction: (action: HeaderAction) => void;
  onCreate: () => void;
}) {
  const back = (
    <Link
      href="/products"
      className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
      <ArrowLeft className="size-4" />
      Products
    </Link>
  );

  if (isNew || !product) {
    return (
      <div className="flex flex-col gap-2">
        {back}
        <PageHeader
          title={isNew ? 'New product' : 'Product'}
          description="Add a new item to the global catalog."
          actions={
            isNew ? (
              <>
                <Link href="/products">
                  <Button variant="secondary">Cancel</Button>
                </Link>
                <Button onClick={onCreate} loading={saving}>
                  <Plus />
                  Create product
                </Button>
              </>
            ) : null
          }
        />
      </div>
    );
  }

  const merged = Boolean(product.mergedIntoId);
  const archived = Boolean(product.archivedAt);

  // Secondary actions live in the ⋯ menu; only those that fit the row's state appear.
  const menu: MenuItem[] = [];
  if (!merged && !archived) {
    menu.push({
      label: 'Merge into another product…',
      icon: <GitMerge />,
      onSelect: () => onAction('merge'),
    });
    menu.push({ label: 'Archive', icon: <Archive />, onSelect: () => onAction('archive') });
  }
  if (!merged && archived) {
    // A merged row is archived for good; the API refuses to restore it.
    menu.push({
      label: 'Restore',
      icon: <ArchiveRestore />,
      onSelect: () => onAction('restore'),
    });
    menu.push({
      label: 'Delete permanently…',
      icon: <Trash2 />,
      tone: 'danger',
      separated: true,
      onSelect: () => onAction('delete'),
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {back}
      <div className="flex items-start gap-4">
        {product.imageUrl ? (
          // Plain <img>: provider CDN hosts are open-ended (see CLAUDE.md).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt=""
            className="size-16 shrink-0 rounded-xl border border-line bg-surface object-contain p-1"
          />
        ) : (
          <span className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-line text-muted/60">
            <ImageOff className="size-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <PageHeader
            title={name.trim() || product.name}
            description={
              <span className="flex flex-wrap items-center gap-2">
                <Badge dot {...productStatus(product)} />
                {merged ? (
                  <Badge label="Merged" />
                ) : archived ? (
                  <Badge label="Archived" tone="danger" />
                ) : null}
                {dirty ? <Badge label="Unsaved changes" tone="accent" /> : null}
                <span>{SOURCE_LABEL[product.source] ?? product.source}</span>
                <span aria-hidden>·</span>
                <span className="tnum">updated {fmtRelative(product.updatedAt)}</span>
              </span>
            }
            actions={
              <>
                {product.verification !== 'verified' ? (
                  <Button
                    onClick={() => onAction('approve')}
                    loading={busy === 'approve'}
                    disabled={busy !== null}>
                    <CheckCircle2 />
                    Approve → Global
                  </Button>
                ) : null}
                {product.verification !== 'rejected' ? (
                  <Button
                    variant="secondary"
                    onClick={() => onAction('reject')}
                    loading={busy === 'reject'}
                    disabled={busy !== null}>
                    <XCircle />
                    Reject
                  </Button>
                ) : null}
                {menu.length > 0 ? (
                  <DropdownMenu
                    label="More actions"
                    items={menu}
                    trigger={
                      <span className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-ink shadow-sm transition hover:bg-ground">
                        <MoreHorizontal className="size-4" />
                      </span>
                    }
                  />
                ) : null}
              </>
            }
          />
        </div>
      </div>
    </div>
  );
}
