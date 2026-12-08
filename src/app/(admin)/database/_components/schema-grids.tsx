'use client';

import { Link2, ListTree } from 'lucide-react';

import { Badge, DataTable, EmptyState, type Column } from '@/components/ui';
import type { SchemaColumn, SchemaIndex, SchemaRelation, SchemaTable } from '@/lib/types';

/** The Columns tab: one row per column, with keys, defaults and its documentation. */
export function ColumnsGrid({
  table,
  isEnum,
  onOpenTable,
  onOpenEnum,
}: {
  table: SchemaTable;
  isEnum: (type: string) => boolean;
  onOpenTable: (table: string) => void;
  onOpenEnum: (name: string) => void;
}) {
  type Row = SchemaColumn & { n: number };
  const columns: Column<Row>[] = [
    {
      key: 'n',
      header: '#',
      width: 'w-10',
      cell: (c) => <span className="tnum text-muted">{c.n}</span>,
    },
    {
      key: 'column',
      header: 'Column',
      cell: (c) => (
        <span className="font-mono font-semibold text-ink">
          {c.column}
          {c.column !== c.name ? (
            <span className="block text-[11px] font-normal text-muted">field {c.name}</span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      cell: (c) =>
        c.kind === 'enum' && isEnum(c.type) ? (
          <button
            type="button"
            onClick={() => onOpenEnum(c.type)}
            className="font-mono text-accent-deep hover:underline">
            {c.type}
            {c.isList ? '[]' : ''}
          </button>
        ) : (
          <span className="font-mono text-brand-deep">
            {c.type}
            {c.isList ? '[]' : ''}
          </span>
        ),
    },
    {
      key: 'null',
      header: 'Null',
      cell: (c) => (
        <span className={c.nullable ? 'text-xs text-muted' : 'text-xs font-semibold text-ink'}>
          {c.nullable ? 'NULL' : 'NOT NULL'}
        </span>
      ),
    },
    {
      key: 'default',
      header: 'Default',
      hideBelow: 'md',
      cell: (c) => (
        <span className="font-mono text-xs text-muted">
          {c.isUpdatedAt ? '@updatedAt' : (c.default ?? '')}
        </span>
      ),
    },
    {
      key: 'keys',
      header: 'Keys',
      cell: (c) => (
        <span className="flex flex-wrap gap-1">
          {c.isId ? <Badge label="PK" tone="accent" /> : null}
          {c.isUnique ? <Badge label="UNIQUE" tone="ok" /> : null}
          {c.references ? (
            <button
              type="button"
              onClick={() => onOpenTable(c.references!.table)}
              title={`ON DELETE ${c.references.onDelete}`}
              className="inline-flex items-center gap-1 rounded-md border border-line bg-ground px-2 py-0.5 font-mono text-[11px] text-ink transition hover:border-brand hover:text-brand-deep">
              <Link2 className="size-3" />
              {c.references.table}.{c.references.column}
            </button>
          ) : null}
        </span>
      ),
    },
    {
      key: 'doc',
      header: 'Notes',
      hideBelow: 'lg',
      cell: (c) => (
        <span className="block max-w-[22rem] text-xs whitespace-pre-line text-muted">
          {c.documentation ?? ''}
        </span>
      ),
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={table.columns.map((c, i) => ({ ...c, n: i + 1 }))}
      getRowId={(c) => c.column}
    />
  );
}

export function RelationsGrid({
  table,
  onOpenTable,
}: {
  table: SchemaTable;
  onOpenTable: (table: string) => void;
}) {
  const columns: Column<SchemaRelation>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (r) => <span className="font-mono font-semibold text-ink">{r.name}</span>,
    },
    {
      key: 'type',
      header: 'Type',
      cell: (r) => (
        <Badge label={r.cardinality} tone={r.cardinality === 'one-to-many' ? 'neutral' : 'ok'} />
      ),
    },
    {
      key: 'table',
      header: 'Table',
      cell: (r) => (
        <button
          type="button"
          onClick={() => onOpenTable(r.table)}
          className="font-mono text-brand-deep hover:underline">
          {r.table}
        </button>
      ),
    },
    {
      key: 'join',
      header: 'Join',
      cell: (r) => (
        <span className="font-mono text-xs text-muted">
          {r.fields.length
            ? `${r.fields.join(', ')} → ${r.table}.${r.references.join(', ')}`
            : `key held by ${r.table}`}
        </span>
      ),
    },
    {
      key: 'onDelete',
      header: 'On delete',
      cell: (r) => <span className="font-mono text-xs text-muted">{r.onDelete ?? ''}</span>,
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={table.relations}
      getRowId={(r) => r.name}
      empty={<EmptyState icon={<Link2 />} title="No relations" />}
    />
  );
}

export function IndexesGrid({ table }: { table: SchemaTable }) {
  const columns: Column<SchemaIndex>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (ix) => <span className="font-mono font-semibold text-ink">{ix.name}</span>,
    },
    {
      key: 'kind',
      header: 'Kind',
      cell: (ix) => (
        <span className="flex gap-1">
          {ix.primary ? <Badge label="PRIMARY" tone="accent" /> : null}
          {ix.unique && !ix.primary ? <Badge label="UNIQUE" tone="ok" /> : null}
          {!ix.unique ? <Badge label="INDEX" tone="neutral" /> : null}
        </span>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      cell: (ix) => <span className="font-mono text-xs text-muted uppercase">{ix.method}</span>,
    },
    {
      key: 'definition',
      header: 'Definition',
      cell: (ix) => (
        <code className="block font-mono text-xs break-all whitespace-pre-wrap text-ink">
          {ix.definition}
        </code>
      ),
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={table.indexes}
      getRowId={(ix) => ix.name}
      empty={
        <EmptyState
          icon={<ListTree />}
          title="No indexes"
          description="No indexes were found in the database for this table."
        />
      }
    />
  );
}
