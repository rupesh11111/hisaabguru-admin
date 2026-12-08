import { Check } from 'lucide-react';

import { cn } from '@/components/ui';

const STEPS = [
  { title: 'Add rows', hint: 'Paste a CSV or scan barcodes' },
  { title: 'Review', hint: 'Fix or skip invalid rows' },
  { title: 'Results', hint: 'Created, updated, failed' },
];

/** Where the admin is in the flow. Derived from the page's data, never clicked. */
export function ImportSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="grid gap-2 rounded-xl border border-line bg-surface p-2 shadow-sm sm:grid-cols-3">
      {STEPS.map((s, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li
            key={s.title}
            aria-current={active ? 'step' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2',
              active && 'bg-brand-tint',
            )}>
            <span
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                done
                  ? 'bg-ok-tint text-ok'
                  : active
                    ? 'bg-brand text-white'
                    : 'bg-ground text-muted',
              )}>
              {done ? <Check className="size-4" /> : n}
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  'block text-sm font-semibold',
                  active || done ? 'text-ink' : 'text-muted',
                )}>
                {s.title}
              </span>
              <span className="block truncate text-xs text-muted">{s.hint}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
