'use client';

import { Badge, DataTable, type Column } from '@/components/ui';

import { rowProblem, type ParsedRow } from './csv';

type Row = ParsedRow & { index: number };

const CELL_INPUT =
  'w-full min-w-0 rounded-md border border-line bg-surface px-2 py-1 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15';

/**
 * The rows about to be sent, each with its own verdict. In scan mode the cells are
 * editable, because a lookup that missed leaves the admin to fill the blanks in.
 */
export function PreviewTable({
  rows,
  editable,
  onEdit,
}: {
  rows: ParsedRow[];
  editable: boolean;
  onEdit: (index: number, patch: Partial<ParsedRow>) => void;
}) {
  const text = (
    r: Row,
    key: 'name' | 'category' | 'unit' | 'packSize',
    placeholder: string,
    strong = false,
  ) =>
    editable ? (
      <input
        aria-label={`${placeholder}, row ${r.line}`}
        value={r[key] ?? ''}
        onChange={(e) => onEdit(r.index, { [key]: e.target.value })}
        placeholder={placeholder}
        className={CELL_INPUT}
      />
    ) : (
      <span className={strong ? 'font-semibold text-ink' : 'text-muted'}>{r[key] || '—'}</span>
    );

  const columns: Column<Row>[] = [
    {
      key: 'line',
      header: '#',
      width: 'w-12',
      cell: (r) => <span className="tnum text-muted">{r.line}</span>,
    },
    {
      key: 'check',
      header: 'Check',
      width: 'w-44',
      cell: (r) => {
        const problem = rowProblem(r);
        return problem ? (
          <span className="flex flex-col items-start gap-1">
            <Badge dot label="Skipped" tone="danger" />
            <span className="text-xs font-medium text-danger">{problem}</span>
          </span>
        ) : (
          <Badge dot label="Ready" tone="ok" />
        );
      },
    },
    { key: 'name', header: 'Name', cell: (r) => text(r, 'name', 'Product name', true) },
    { key: 'category', header: 'Category', width: 'w-36', cell: (r) => text(r, 'category', 'Category') },
    { key: 'unit', header: 'Unit', width: 'w-28', cell: (r) => text(r, 'unit', 'Unit') },
    { key: 'pack', header: 'Pack size', width: 'w-28', cell: (r) => text(r, 'packSize', '100 g') },
    {
      key: 'barcodes',
      header: 'Barcodes',
      cell: (r) => (
        <span className="tnum font-mono text-xs text-muted">
          {r.barcodes?.join(', ') || '—'}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows.map((r, index) => ({ ...r, index }))}
      getRowId={(r) => `${r.line}-${r.index}`}
    />
  );
}
