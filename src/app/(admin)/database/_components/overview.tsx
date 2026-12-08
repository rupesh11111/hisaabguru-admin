'use client';

import { SearchX } from 'lucide-react';

import { Card, DataTable, EmptyState, type Column } from '@/components/ui';
import type { SchemaTable } from '@/lib/types';

import { fmtBytes, fmtRows } from '../_lib/format';
import type { OverviewSort } from '../_lib/use-database-view';

const COLUMNS: Column<SchemaTable>[] = [
  {
    key: 'table',
    header: 'Table',
    sortKey: 'name',
    cell: (t) => <span className="font-mono text-[13px] font-semibold text-ink">{t.table}</span>,
  },
  {
    key: 'model',
    header: 'Model',
    hideBelow: 'md',
    cell: (t) => <span className="text-muted">{t.model}</span>,
  },
  {
    key: 'columns',
    header: 'Columns',
    align: 'right',
    hideBelow: 'sm',
    cell: (t) => <span className="tnum text-muted">{t.columns.length}</span>,
  },
  {
    key: 'indexes',
    header: 'Indexes',
    align: 'right',
    hideBelow: 'sm',
    cell: (t) => <span className="tnum text-muted">{t.indexes.length}</span>,
  },
  {
    key: 'rows',
    header: 'Rows',
    align: 'right',
    sortKey: 'rows',
    cell: (t) => <span className="tnum font-semibold text-ink">{fmtRows(t)}</span>,
  },
  {
    key: 'size',
    header: 'Size',
    align: 'right',
    sortKey: 'size',
    cell: (t) => <span className="tnum text-muted">{fmtBytes(t.totalBytes)}</span>,
  },
];

/** Every table at a glance; a row opens it. */
export function Overview({
  tables,
  sort,
  onSort,
  onOpen,
}: {
  tables: SchemaTable[];
  sort: OverviewSort;
  onSort: (sort: OverviewSort) => void;
  onOpen: (table: string) => void;
}) {
  const sorted = [...tables].sort((a, b) =>
    sort === 'rows'
      ? (b.rowEstimate ?? -1) - (a.rowEstimate ?? -1)
      : sort === 'size'
        ? (b.totalBytes ?? -1) - (a.totalBytes ?? -1)
        : a.table.localeCompare(b.table),
  );
  return (
    <Card
      flush
      title="All tables"
      subtitle="Click a table to browse its rows and structure. Rows marked ~ are Postgres estimates.">
      <DataTable
        columns={COLUMNS}
        rows={sorted}
        getRowId={(t) => t.table}
        sortKey={sort}
        onSort={(k) => onSort(k as OverviewSort)}
        onRowClick={(t) => onOpen(t.table)}
        empty={
          <EmptyState
            icon={<SearchX />}
            title="No tables match"
            description="Clear the filter on the left to see every table."
          />
        }
      />
    </Card>
  );
}
