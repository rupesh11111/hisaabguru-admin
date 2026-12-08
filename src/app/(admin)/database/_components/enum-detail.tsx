'use client';

import { List } from 'lucide-react';

import { Card } from '@/components/ui';
import type { SchemaEnum, SchemaTable } from '@/lib/types';

/** An enum: its values and every column that uses it. */
export function EnumDetail({
  value,
  tables,
  onOpenTable,
}: {
  value: SchemaEnum;
  tables: SchemaTable[];
  onOpenTable: (t: string) => void;
}) {
  const usedBy = tables.flatMap((t) =>
    t.columns
      .filter((c) => c.type === value.name)
      .map((c) => ({ table: t.table, column: c.column })),
  );
  return (
    <Card>
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-accent-tint p-1.5 text-accent-deep">
            <List className="size-4" />
          </span>
          <h2 className="font-mono text-lg font-bold text-ink">{value.name}</h2>
          <span className="text-sm text-muted">enum</span>
        </div>
        {value.documentation ? (
          <p className="rounded-lg border border-line bg-ground px-3 py-2 text-sm whitespace-pre-line text-muted">
            {value.documentation}
          </p>
        ) : null}
        <div>
          <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">
            Values ({value.values.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {value.values.map((v) => (
              <span
                key={v}
                className="rounded-lg border border-line bg-ground px-2.5 py-1 font-mono text-sm text-ink">
                {v}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">Used by</p>
          {usedBy.length === 0 ? (
            <p className="text-sm text-muted">No column uses this enum.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {usedBy.map((u) => (
                <li key={`${u.table}.${u.column}`}>
                  <button
                    type="button"
                    onClick={() => onOpenTable(u.table)}
                    className="font-mono text-brand-deep hover:underline">
                    {u.table}.{u.column}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
