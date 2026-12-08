'use client';

import { CircleCheck, CircleX, ListChecks, RefreshCw } from 'lucide-react';
import Link from 'next/link';

import {
  Badge,
  Card,
  DataTable,
  StatTile,
  type BadgeTone,
  type Column,
} from '@/components/ui';
import type { BulkImportResult, BulkImportRowResult } from '@/lib/types';

import { describeMapped } from './csv';

const STATUS: Record<BulkImportRowResult['status'], { label: string; tone: BadgeTone }> = {
  created: { label: 'Created', tone: 'ok' },
  updated: { label: 'Updated', tone: 'accent' },
  failed: { label: 'Failed', tone: 'danger' },
};

function resultColumns(lines: number[]): Column<BulkImportRowResult>[] {
  return [
    {
      key: 'row',
      header: 'Line',
      width: 'w-14',
      // `index` points into the rows that were sent; map it back to the source line.
      cell: (r) => <span className="tnum text-muted">{lines[r.index] ?? '—'}</span>,
    },
    {
      key: 'product',
      header: 'Product',
      cell: (r) =>
        r.productId ? (
          <Link
            href={`/products/${r.productId}`}
            className="font-semibold text-ink hover:text-brand-deep hover:underline">
            {r.name}
          </Link>
        ) : (
          <span className="font-semibold text-ink">{r.name}</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      width: 'w-28',
      cell: (r) => <Badge dot {...STATUS[r.status]} />,
    },
    {
      key: 'notes',
      header: 'Notes',
      cell: (r) => {
        const note = r.message ?? describeMapped(r.mapped);
        return (
          <span className={r.status === 'failed' ? 'text-danger' : 'text-muted'}>
            {note ?? '—'}
          </span>
        );
      },
    },
  ];
}

export function ImportResults({
  result,
  lines,
}: {
  result: BulkImportResult;
  /** Source line of each sent row, in the order sent. */
  lines: number[];
}) {
  const { summary } = result;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total" value={summary.total} icon={<ListChecks />} />
        <StatTile label="Created" value={summary.created} icon={<CircleCheck />} />
        <StatTile label="Updated" value={summary.updated} icon={<RefreshCw />} />
        <StatTile label="Failed" value={summary.failed} icon={<CircleX />} />
      </div>

      <Card
        flush
        className="overflow-hidden"
        title="Import result"
        subtitle="The outcome of each row. Notes show any category or unit the server mapped onto the list.">
        <DataTable columns={resultColumns(lines)} rows={result.results} getRowId={(r) => String(r.index)} />
      </Card>
    </div>
  );
}
