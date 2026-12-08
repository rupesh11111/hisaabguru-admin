import type { SchemaTable } from '@/lib/types';

export function fmtBytes(n: number | null): string {
  if (n === null) return '—';
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`;
}

/** `~` marks Postgres's estimate; an exact count has none. */
export function fmtRows(t: Pick<SchemaTable, 'rowEstimate' | 'rowCountExact'>): string {
  if (t.rowEstimate === null) return '—';
  return `${t.rowCountExact ? '' : '~'}${t.rowEstimate.toLocaleString('en-IN')}`;
}
