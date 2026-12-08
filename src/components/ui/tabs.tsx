'use client';

import { cn } from './cn';

export type TabItem<T extends string> = {
  value: T;
  label: string;
  /** Shown beside the label; `null` while it is loading. */
  count?: number | null;
  /** Draws attention to the count (e.g. items awaiting review). */
  highlight?: boolean;
};

const fmt = new Intl.NumberFormat('en-IN');

/** Underlined tab strip with counts, for switching between views of one list. */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              '-mb-px inline-flex items-center gap-2 border-b-2 px-3 pt-1 pb-2.5 text-sm font-semibold whitespace-nowrap transition',
              active
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:border-line hover:text-ink',
            )}>
            {tab.label}
            {tab.count !== undefined ? (
              <span
                className={cn(
                  'tnum min-w-6 rounded-full px-1.5 py-px text-center text-[11px] font-bold',
                  tab.highlight && tab.count
                    ? 'bg-accent-tint text-accent-deep'
                    : active
                      ? 'bg-brand-tint text-brand-deep'
                      : 'bg-ground text-muted',
                )}>
                {tab.count === null ? '–' : fmt.format(tab.count)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
