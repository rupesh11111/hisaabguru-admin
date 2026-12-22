'use client';

import { ArrowDown } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from './cn';
import { Checkbox } from './input';
import { Skeleton } from './spinner';

// ----- Primitives (pages not yet on DataTable use these inside a padded Card) -----

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-5 -mb-5 overflow-x-auto">
      <table className="w-full min-w-[42rem] border-collapse text-sm">{children}</table>
    </div>
  );
}

export function Th({
  children,
  align = 'left',
  className,
}: {
  children?: ReactNode;
  align?: 'left' | 'right';
  className?: string;
}) {
  return (
    <th
      className={cn(
        'whitespace-nowrap border-b border-line bg-ground/60 px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-muted',
        align === 'right' ? 'text-right' : 'text-left',
        className,
      )}>
      {children}
    </th>
  );
}

export function Td({
  children,
  align = 'left',
  className,
}: {
  children?: ReactNode;
  align?: 'left' | 'right';
  className?: string;
}) {
  return (
    <td
      className={cn(
        'border-b border-line px-5 py-3 align-middle',
        align === 'right' ? 'text-right' : 'text-left',
        className,
      )}>
      {children}
    </td>
  );
}

// ----- DataTable: the one list table every admin page should use -----

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: 'left' | 'right';
  /** Tailwind width class, e.g. `w-28`. */
  width?: string;
  /** Makes the header a sort button that reports this key. */
  sortKey?: string;
  /** Hidden below this breakpoint, to keep narrow screens readable. */
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
};

export type TableSelection<T> = {
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  /** Rows that may be ticked; others show no checkbox. */
  isSelectable?: (row: T) => boolean;
  /** Hard cap, e.g. the API's bulk limit. */
  max?: number;
};

const HIDE: Record<NonNullable<Column<unknown>['hideBelow']>, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
};

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  refreshing = false,
  empty,
  selection,
  sortKey,
  onSort,
  onRowClick,
  skeletonRows = 8,
}: {
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** First load: shows skeleton rows. */
  loading?: boolean;
  /** A later load: keeps the current rows on screen, dimmed. */
  refreshing?: boolean;
  empty?: ReactNode;
  selection?: TableSelection<T>;
  sortKey?: string;
  onSort?: (key: string) => void;
  onRowClick?: (row: T) => void;
  skeletonRows?: number;
}) {
  const selectable = selection
    ? rows.filter((r) => selection.isSelectable?.(r) ?? true)
    : [];
  const pickable = selection?.max ? selectable.slice(0, selection.max) : selectable;
  const tickedHere = selection
    ? selectable.filter((r) => selection.selected.has(getRowId(r))).length
    : 0;
  const allTicked = pickable.length > 0 && tickedHere >= pickable.length;

  const toggleAll = () => {
    if (!selection) return;
    selection.onChange(allTicked ? new Set() : new Set(pickable.map(getRowId)));
  };
  const toggleOne = (id: string) => {
    if (!selection) return;
    const next = new Set(selection.selected);
    if (next.has(id)) next.delete(id);
    else if (!selection.max || next.size < selection.max) next.add(id);
    selection.onChange(next);
  };

  const colCount = columns.length + (selection ? 1 : 0);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-sm">
        <thead className="sticky top-0 z-10">
          <tr>
            {selection ? (
              <th className="w-10 border-b border-line bg-ground/80 py-2.5 pr-1 pl-5 text-left backdrop-blur">
                <Checkbox
                  label="Select all rows on this page"
                  checked={allTicked}
                  indeterminate={tickedHere > 0}
                  disabled={pickable.length === 0}
                  onChange={toggleAll}
                />
              </th>
            ) : null}
            {columns.map((col) => {
              const active = col.sortKey !== undefined && col.sortKey === sortKey;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? 'descending' : undefined}
                  className={cn(
                    'whitespace-nowrap border-b border-line bg-ground/80 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-muted backdrop-blur first:pl-5 last:pr-5',
                    col.align === 'right' ? 'text-right' : 'text-left',
                    col.width,
                    col.hideBelow && HIDE[col.hideBelow],
                  )}>
                  {col.sortKey && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.sortKey!)}
                      className={cn(
                        'inline-flex items-center gap-1 uppercase hover:text-ink',
                        active && 'text-ink',
                      )}>
                      {col.header}
                      <ArrowDown
                        className={cn('size-3 transition', active ? 'opacity-100' : 'opacity-0')}
                      />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className={cn('transition-opacity', refreshing && 'opacity-60')}>
          {loading && rows.length === 0 ? (
            Array.from({ length: skeletonRows }, (_, i) => (
              <tr key={i}>
                {Array.from({ length: colCount }, (_, j) => (
                  <td key={j} className="border-b border-line px-4 py-3.5 first:pl-5 last:pr-5">
                    <Skeleton className={j === (selection ? 1 : 0) ? 'h-4 w-48' : 'h-4 w-16'} />
                  </td>
                ))}
              </tr>
            ))
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={colCount}>{empty}</td>
            </tr>
          ) : (
            rows.map((row) => {
              const id = getRowId(row);
              const ticked = selection?.selected.has(id) ?? false;
              const canTick = selection ? (selection.isSelectable?.(row) ?? true) : false;
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'group transition-colors hover:bg-ground/60',
                    ticked && 'bg-brand-tint/50 hover:bg-brand-tint/70',
                    onRowClick && 'cursor-pointer',
                  )}>
                  {selection ? (
                    <td className="w-10 border-b border-line py-3 pr-1 pl-5">
                      {canTick ? (
                        <Checkbox
                          label="Select row"
                          checked={ticked}
                          disabled={
                            !ticked &&
                            selection.max !== undefined &&
                            selection.selected.size >= selection.max
                          }
                          onChange={() => toggleOne(id)}
                        />
                      ) : null}
                    </td>
                  ) : null}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'border-b border-line px-4 py-3 align-middle first:pl-5 last:pr-5',
                        col.align === 'right' ? 'text-right' : 'text-left',
                        col.hideBelow && HIDE[col.hideBelow],
                      )}>
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
