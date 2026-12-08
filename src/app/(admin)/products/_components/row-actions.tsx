'use client';

import { Archive, ArchiveRestore, CheckCircle2, ExternalLink, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

import { DropdownMenu, type MenuItem } from '@/components/ui';

import type { ProductRow } from './product-columns';

export type RowAction = 'open' | 'approve' | 'reject' | 'archive' | 'restore';

/** Only the actions that make sense for this row's state are offered. */
export function RowActions({
  row,
  onAction,
  trigger,
}: {
  row: ProductRow;
  onAction: (action: RowAction, row: ProductRow) => void;
  trigger: ReactNode;
}) {
  const live = !row.archivedAt;
  const items: MenuItem[] = [
    { label: 'Open details', icon: <ExternalLink />, onSelect: () => onAction('open', row) },
  ];
  if (live && row.verification !== 'verified') {
    items.push({
      label: 'Approve → Global',
      icon: <CheckCircle2 />,
      onSelect: () => onAction('approve', row),
      separated: true,
    });
  }
  if (live && row.verification !== 'rejected') {
    items.push({
      label: 'Reject',
      icon: <XCircle />,
      tone: 'danger',
      onSelect: () => onAction('reject', row),
      separated: items.length === 1,
    });
  }
  if (live) {
    items.push({
      label: 'Archive',
      icon: <Archive />,
      onSelect: () => onAction('archive', row),
      separated: true,
    });
  } else if (!row.mergedIntoId) {
    // A merged row is archived for good; the API refuses to restore it.
    items.push({
      label: 'Restore',
      icon: <ArchiveRestore />,
      onSelect: () => onAction('restore', row),
      separated: true,
    });
  }
  return <DropdownMenu label={`Actions for ${row.name}`} trigger={trigger} items={items} />;
}
