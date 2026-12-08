'use client';

import { LayoutGrid, List, Table2 } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn, SearchInput } from '@/components/ui';
import type { SchemaEnum, SchemaTable } from '@/lib/types';

import { fmtRows } from '../_lib/format';

/** Left panel: every table (with its row count) and enum, filtered by one box. */
export function Explorer({
  tables,
  enums,
  search,
  onSearch,
  selectedTable,
  selectedEnum,
  onOverview,
  onTable,
  onEnum,
}: {
  tables: SchemaTable[];
  enums: SchemaEnum[];
  search: string;
  onSearch: (v: string) => void;
  selectedTable: string | null;
  selectedEnum: string | null;
  onOverview: () => void;
  onTable: (table: string) => void;
  onEnum: (name: string) => void;
}) {
  return (
    <aside className="flex max-h-[45vh] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-sm md:sticky md:top-4 md:max-h-[calc(100vh-7rem)]">
      <div className="border-b border-line p-3">
        <SearchInput value={search} onChange={onSearch} placeholder="Filter tables, columns…" />
      </div>
      <nav aria-label="Tables" className="flex-1 overflow-y-auto p-2 text-sm">
        <Item active={!selectedTable && !selectedEnum} onClick={onOverview}>
          <LayoutGrid className="size-4 shrink-0 opacity-70" />
          <span className="font-semibold">All tables</span>
        </Item>

        <Heading label="Tables" count={tables.length} />
        {tables.length === 0 ? <None /> : null}
        {tables.map((t) => (
          <Item key={t.table} active={selectedTable === t.table} onClick={() => onTable(t.table)}>
            <Table2 className="size-4 shrink-0 opacity-70" />
            <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{t.table}</span>
            <span className="tnum shrink-0 text-[11px] opacity-70">{fmtRows(t)}</span>
          </Item>
        ))}

        <Heading label="Enums" count={enums.length} />
        {enums.length === 0 ? <None /> : null}
        {enums.map((e) => (
          <Item key={e.name} active={selectedEnum === e.name} onClick={() => onEnum(e.name)}>
            <List className="size-4 shrink-0 opacity-70" />
            <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{e.name}</span>
            <span className="tnum shrink-0 text-[11px] opacity-70">{e.values.length}</span>
          </Item>
        ))}
      </nav>
    </aside>
  );
}

function Heading({ label, count }: { label: string; count: number }) {
  return (
    <p className="flex items-center justify-between px-2 pt-4 pb-1 text-[11px] font-bold tracking-wider text-muted uppercase">
      {label}
      <span className="tnum font-semibold">{count}</span>
    </p>
  );
}

function None() {
  return <p className="px-2 py-1 text-xs text-muted">No match.</p>;
}

function Item({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition',
        active
          ? 'bg-brand-tint font-semibold text-brand-deep'
          : 'text-ink hover:bg-ground',
      )}>
      {children}
    </button>
  );
}
