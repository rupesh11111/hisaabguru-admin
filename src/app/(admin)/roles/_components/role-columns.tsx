'use client';

import { KeyRound, MoreHorizontal, Trash2 } from 'lucide-react';

import { Badge, DropdownMenu, type Column } from '@/components/ui';
import type { ApiRole } from '@/lib/types';

const nf = new Intl.NumberFormat('en-IN');

export type RoleAction = 'edit' | 'delete';

export function roleColumns(
  total: number | null,
  onAction: (action: RoleAction, role: ApiRole) => void,
): Column<ApiRole>[] {
  return [
    {
      key: 'role',
      header: 'Role',
      sortKey: 'name',
      cell: (r) => (
        <span className="block min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold text-ink">{r.label}</span>
            {r.isSystem ? <Badge label="System" tone="accent" /> : null}
          </span>
          <span className="mt-0.5 block font-mono text-xs text-muted">{r.key}</span>
          {r.description ? (
            <span className="mt-0.5 block max-w-md truncate text-xs text-muted">{r.description}</span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'permissions',
      header: 'Permissions',
      sortKey: 'permissions',
      width: 'w-48',
      cell: (r) => {
        const pct = total ? Math.min(100, (r.permissions.length / total) * 100) : 0;
        return (
          <span className="flex items-center gap-3">
            <span className="tnum w-14 shrink-0 font-semibold text-ink">
              {r.permissions.length}
              {total ? <span className="font-normal text-muted">/{total}</span> : null}
            </span>
            {total ? (
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-ground">
                <span className="block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </span>
            ) : null}
          </span>
        );
      },
    },
    {
      key: 'users',
      header: 'Users',
      sortKey: 'users',
      align: 'right',
      width: 'w-24',
      cell: (r) => <span className="tnum text-ink">{nf.format(r.usersCount)}</span>,
    },
    {
      key: 'memberships',
      header: 'Memberships',
      align: 'right',
      width: 'w-32',
      hideBelow: 'md',
      cell: (r) => <span className="tnum text-ink">{nf.format(r.membershipsCount)}</span>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      width: 'w-12',
      cell: (r) => (
        <DropdownMenu
          label={`Actions for ${r.label}`}
          trigger={
            <span className="flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-ground hover:text-ink">
              <MoreHorizontal className="size-4" />
            </span>
          }
          items={[
            { label: 'Edit permissions', icon: <KeyRound />, onSelect: () => onAction('edit', r) },
            {
              // System roles can be renamed but not deleted; the API enforces it too.
              label: r.isSystem ? 'Delete (system role)' : 'Delete role',
              icon: <Trash2 />,
              tone: 'danger',
              separated: true,
              disabled: r.isSystem,
              onSelect: () => onAction('delete', r),
            },
          ]}
        />
      ),
    },
  ];
}
