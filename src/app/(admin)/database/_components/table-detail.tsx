'use client';

import { KeyRound, Table2 } from 'lucide-react';
import type { ReactNode } from 'react';

import { type DataFilter, TableData } from '@/components/database/table-data';
import { Tabs } from '@/components/ui';
import type { SchemaTable } from '@/lib/types';

import { fmtBytes, fmtRows } from '../_lib/format';
import type { TableTab } from '../_lib/use-database-view';
import { ColumnsGrid, IndexesGrid, RelationsGrid } from './schema-grids';

/** One table: its header facts, then Data (rows) and the three structure tabs. */
export function TableDetail({
  table,
  initialFilter,
  tab,
  onTab,
  onOpenTable,
  onOpenEnum,
  isEnum,
}: {
  table: SchemaTable;
  initialFilter?: DataFilter;
  tab: TableTab;
  onTab: (t: TableTab) => void;
  onOpenTable: (t: string, filter?: DataFilter) => void;
  onOpenEnum: (e: string) => void;
  isEnum: (type: string) => boolean;
}) {
  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
      <header className="border-b border-line px-5 pt-4 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-brand-tint p-1.5 text-brand-deep">
            <Table2 className="size-4" />
          </span>
          <h2 className="font-mono text-lg font-bold text-ink">{table.table}</h2>
          {table.model !== table.table ? (
            <span className="text-sm text-muted">model {table.model}</span>
          ) : null}
        </div>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm">
          <Fact label="Rows">{fmtRows(table)}</Fact>
          <Fact label="Size">{fmtBytes(table.totalBytes)}</Fact>
          <Fact label="Primary key">
            <span className="inline-flex items-center gap-1 font-mono">
              <KeyRound className="size-3.5 text-accent-deep" />
              {table.primaryKey.join(', ') || '—'}
            </span>
          </Fact>
        </dl>
        {table.documentation ? (
          <p className="mt-3 rounded-lg border border-line bg-ground px-3 py-2 text-sm whitespace-pre-line text-muted">
            {table.documentation}
          </p>
        ) : null}
      </header>

      <div className="px-3 pt-1">
        <Tabs
          value={tab}
          onChange={onTab}
          items={[
            { value: 'data', label: 'Data' },
            { value: 'columns', label: 'Columns', count: table.columns.length },
            { value: 'relations', label: 'Relations', count: table.relations.length },
            { value: 'indexes', label: 'Indexes', count: table.indexes.length },
          ]}
        />
      </div>

      {/* Data stays mounted only while shown; its view resets with the table key above. */}
      {tab === 'data' ? (
        <TableData table={table} initialFilter={initialFilter} onOpenRef={onOpenTable} />
      ) : tab === 'columns' ? (
        <ColumnsGrid
          table={table}
          isEnum={isEnum}
          onOpenTable={onOpenTable}
          onOpenEnum={onOpenEnum}
        />
      ) : tab === 'relations' ? (
        <RelationsGrid table={table} onOpenTable={onOpenTable} />
      ) : (
        <IndexesGrid table={table} />
      )}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</dt>
      <dd className="tnum font-semibold text-ink">{children}</dd>
    </div>
  );
}
