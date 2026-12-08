'use client';

import { Archive, ArchiveRestore, MoreHorizontal, Pencil } from 'lucide-react';

import { Badge, DropdownMenu, type Column } from '@/components/ui';
import type { SubscriptionPlan } from '@/lib/types';

const nf = new Intl.NumberFormat('en-IN');

/** Prices are stored in the smallest currency unit (paise for INR). */
export function formatPrice(minor: number | null, currency: string): string {
  if (minor === null) return 'Custom';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(minor / 100);
}

export type PlanAction = 'edit' | 'archive' | 'restore';

export function planColumns(
  onAction: (action: PlanAction, plan: SubscriptionPlan) => void,
): Column<SubscriptionPlan>[] {
  const num = (n: number) => <span className="tnum text-ink">{nf.format(n)}</span>;
  return [
    {
      key: 'plan',
      header: 'Plan',
      sortKey: 'name',
      cell: (p) => (
        <span className="block min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold text-ink">{p.label}</span>
            {p.isSystem ? <Badge label="System" /> : null}
          </span>
          <span className="mt-0.5 block font-mono text-xs text-muted">{p.key}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: 'w-28',
      cell: (p) =>
        p.archivedAt ? (
          <Badge dot tone="danger" label="Archived" />
        ) : (
          <Badge dot tone="ok" label="Active" />
        ),
    },
    {
      key: 'monthly',
      header: 'Monthly',
      align: 'right',
      cell: (p) => (
        <span className="tnum font-semibold text-ink">{formatPrice(p.priceMonthly, p.currency)}</span>
      ),
    },
    {
      key: 'yearly',
      header: 'Yearly',
      align: 'right',
      hideBelow: 'md',
      cell: (p) => <span className="tnum text-muted">{formatPrice(p.priceYearly, p.currency)}</span>,
    },
    { key: 'shops', header: 'Shops', align: 'right', hideBelow: 'lg', cell: (p) => num(p.maxShops) },
    {
      key: 'items',
      header: 'Items',
      align: 'right',
      hideBelow: 'lg',
      cell: (p) => num(p.maxItemsPerShop),
    },
    {
      key: 'bills',
      header: 'Bills/mo',
      align: 'right',
      hideBelow: 'lg',
      cell: (p) => num(p.maxBillsPerMonth),
    },
    {
      key: 'staff',
      header: 'Staff',
      align: 'right',
      hideBelow: 'lg',
      cell: (p) => num(p.maxEmployeesPerShop),
    },
    {
      key: 'subs',
      header: 'Subscribers',
      align: 'right',
      sortKey: 'subscribers',
      cell: (p) => <span className="tnum font-semibold text-ink">{nf.format(p.subscribersCount)}</span>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      width: 'w-12',
      cell: (p) => (
        <DropdownMenu
          label={`Actions for ${p.label}`}
          trigger={
            <span className="flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-ground hover:text-ink">
              <MoreHorizontal className="size-4" />
            </span>
          }
          items={[
            { label: 'Edit plan', icon: <Pencil />, onSelect: () => onAction('edit', p) },
            p.archivedAt
              ? {
                  label: 'Restore',
                  icon: <ArchiveRestore />,
                  separated: true,
                  onSelect: () => onAction('restore', p),
                }
              : {
                  // The API refuses both cases; greyed out here so nobody has to find out.
                  label: p.isSystem
                    ? 'Archive (system plan)'
                    : p.subscribersCount > 0
                      ? 'Archive (has subscribers)'
                      : 'Archive',
                  icon: <Archive />,
                  tone: 'danger',
                  separated: true,
                  disabled: p.isSystem || p.subscribersCount > 0,
                  onSelect: () => onAction('archive', p),
                },
          ]}
        />
      ),
    },
  ];
}
