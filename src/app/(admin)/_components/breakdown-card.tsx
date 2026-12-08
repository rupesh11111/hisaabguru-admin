import { Card, EmptyState, Skeleton, cn } from '@/components/ui';

const nf = new Intl.NumberFormat('en-IN');

// Token colours only; cycled when there are more rows than shades.
const BAR = ['bg-brand', 'bg-accent', 'bg-brand-deep', 'bg-accent-deep', 'bg-muted'];

/** A count-by-key breakdown drawn as horizontal bars, largest first. */
export function BreakdownCard({
  title,
  subtitle,
  entries,
  labels = {},
  loading,
}: {
  title: string;
  subtitle?: string;
  entries: Array<[string, number | undefined]> | null;
  labels?: Record<string, string>;
  loading: boolean;
}) {
  const rows = (entries ?? [])
    .map(([key, n]) => ({ key, n: n ?? 0 }))
    .sort((a, b) => b.n - a.n);
  const total = rows.reduce((sum, r) => sum + r.n, 0);

  return (
    <Card title={title} subtitle={subtitle}>
      {loading && !entries ? (
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No data yet" />
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((r, i) => {
            const pct = total === 0 ? 0 : (r.n / total) * 100;
            return (
              <li key={r.key} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold text-ink">{labels[r.key] ?? r.key}</span>
                  <span className="tnum text-muted">
                    <span className="font-semibold text-ink">{nf.format(r.n)}</span>
                    {' · '}
                    {pct.toFixed(pct > 0 && pct < 1 ? 1 : 0)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ground">
                  <div
                    className={cn('h-full rounded-full', BAR[i % BAR.length])}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
