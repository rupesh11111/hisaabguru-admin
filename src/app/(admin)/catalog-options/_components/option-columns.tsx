'use client';

import { Archive, ArchiveRestore, Lock, MoreHorizontal, Pencil } from 'lucide-react';

import { Badge, DropdownMenu, type Column, type MenuItem } from '@/components/ui';
import type { CatalogOption } from '@/lib/types';

import { SALE_STYLE_LABEL } from './option-kinds';

export type OptionAction = 'edit' | 'archive' | 'restore';

const nf = new Intl.NumberFormat('en-IN');

function actionsFor(o: CatalogOption, onAction: (a: OptionAction, o: CatalogOption) => void) {
  const items: MenuItem[] = [
    { label: 'Edit', icon: <Pencil />, onSelect: () => onAction('edit', o) },
  ];
  if (o.archivedAt) {
    items.push({
      label: 'Restore',
      icon: <ArchiveRestore />,
      separated: true,
      onSelect: () => onAction('restore', o),
    });
  } else if (o.isSystem) {
    // The API refuses it; the disabled item says why instead of the action vanishing.
    items.push({
      label: 'System option, cannot archive',
      icon: <Lock />,
      separated: true,
      disabled: true,
      onSelect: () => undefined,
    });
  } else {
    items.push({
      label: 'Archive',
      icon: <Archive />,
      tone: 'danger',
      separated: true,
      onSelect: () => onAction('archive', o),
    });
  }
  return items;
}

export function optionColumns(
  onAction: (a: OptionAction, o: CatalogOption) => void,
  shopTypeLabel: (key: string) => string,
): Column<CatalogOption>[] {
  return [
    {
      key: 'value',
      header: 'Value',
      cell: (o) => (
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold text-ink">{o.value}</span>
          {o.archivedAt ? (
            <Badge label="Archived" tone="danger" />
          ) : o.isSystem ? (
            <Badge label="System" tone="accent" />
          ) : o.autoAdded ? (
            <Badge label="Auto · translate" tone="accent" dot />
          ) : null}
        </span>
      ),
    },
    { key: 'hinglish', header: 'Hinglish', cell: (o) => <span className="text-ink">{o.labelHinglish}</span> },
    { key: 'hindi', header: 'Hindi', hideBelow: 'md', cell: (o) => <span className="text-ink">{o.labelHindi}</span> },
    { key: 'english', header: 'English', cell: (o) => <span className="text-ink">{o.labelEnglish}</span> },
    {
      key: 'shops',
      header: 'Offered to',
      hideBelow: 'md',
      cell: (o) => (
        <span className="text-xs text-muted">
          {o.shopTypes.length ? o.shopTypes.map(shopTypeLabel).join(', ') : 'Every shop'}
        </span>
      ),
    },
    {
      key: 'sale',
      header: 'Sold as',
      hideBelow: 'md',
      cell: (o) => (
        <span className="flex flex-col gap-0.5 text-xs">
          <span className="flex flex-wrap items-center gap-1.5">
            {o.saleStyle ? (
              <span className="text-ink">{SALE_STYLE_LABEL[o.saleStyle]}</span>
            ) : (
              <span className="text-muted">—</span>
            )}
            {o.kind === 'UNIT' && o.allowsFraction ? <Badge label="In parts" tone="accent" /> : null}
          </span>
          {o.smallUnit ? (
            <span className="text-muted">
              1 {o.value} = {nf.format(o.smallPer ?? 0)} {o.smallUnit}
            </span>
          ) : null}
          {o.amounts.length ? <span className="tnum text-muted">{o.amounts.join(' · ')}</span> : null}
        </span>
      ),
    },
    {
      key: 'sort',
      header: 'Sort',
      align: 'right',
      width: 'w-16',
      hideBelow: 'lg',
      cell: (o) => <span className="tnum text-muted">{o.sortOrder}</span>,
    },
    {
      key: 'inventory',
      header: 'Inventory',
      align: 'right',
      width: 'w-24',
      cell: (o) => <span className="tnum text-muted">{nf.format(o.usage.inventory)}</span>,
    },
    {
      key: 'products',
      header: 'Products',
      align: 'right',
      width: 'w-24',
      cell: (o) => <span className="tnum text-muted">{nf.format(o.usage.products)}</span>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      width: 'w-12',
      cell: (o) => (
        <DropdownMenu
          label={`Actions for ${o.value}`}
          items={actionsFor(o, onAction)}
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
