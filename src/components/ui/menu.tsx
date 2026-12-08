'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from './cn';

/**
 * A button that opens a small floating panel. Closes on outside click, Escape, and
 * after an item is chosen. The base of DropdownMenu and FilterSelect.
 */
function Popover({
  trigger,
  children,
  align = 'start',
  label,
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative inline-flex" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        {trigger(open)}
      </button>
      {open ? (
        <div
          id={id}
          role="menu"
          className={cn(
            'absolute top-full z-30 mt-1.5 min-w-48 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-lg',
            align === 'end' ? 'right-0' : 'left-0',
          )}>
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

export type MenuItem = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  /** Draws a divider above this item. */
  separated?: boolean;
};

/** The ⋯ row-action menu, or any list of commands behind a button. */
export function DropdownMenu({
  trigger,
  items,
  align = 'end',
  label,
}: {
  trigger: ReactNode;
  items: MenuItem[];
  align?: 'start' | 'end';
  label: string;
}) {
  return (
    <Popover trigger={() => trigger} align={align} label={label}>
      {(close) =>
        items.map((item) => (
          <div key={item.label}>
            {item.separated ? <div className="my-1 border-t border-line" /> : null}
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                close();
                item.onSelect();
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition [&_svg]:size-4',
                'disabled:cursor-not-allowed disabled:opacity-40',
                item.tone === 'danger'
                  ? 'text-danger hover:bg-danger-tint'
                  : 'text-ink hover:bg-ground',
              )}>
              {item.icon ? <span className="text-current opacity-80">{item.icon}</span> : null}
              {item.label}
            </button>
          </div>
        ))
      }
    </Popover>
  );
}

/**
 * A compact filter pill: "Source: Open*Facts ▾". Shows the chosen label when set and
 * stands out, so a glance at the toolbar says which filters are on.
 */
export function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  /** The first option is the "no filter" one. */
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  const current = options.find((o) => o.value === value);
  const active = value !== options[0]?.value;
  return (
    <Popover
      label={`${label} filter`}
      trigger={(open) => (
        <span
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold whitespace-nowrap transition',
            active
              ? 'border-brand/40 bg-brand-tint text-brand-deep'
              : 'border-line bg-surface text-ink shadow-sm hover:bg-ground',
          )}>
          {label}
          {active && current ? <span className="font-bold">: {current.label}</span> : null}
          <ChevronDown className={cn('size-3.5 opacity-60 transition', open && 'rotate-180')} />
        </span>
      )}>
      {(close) => (
        <div className="max-h-72 overflow-y-auto">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="menuitemradio"
              aria-checked={o.value === value}
              onClick={() => {
                onChange(o.value);
                close();
              }}
              className="flex w-full items-center justify-between gap-6 rounded-lg px-2.5 py-2 text-left text-sm text-ink hover:bg-ground">
              {o.label}
              {o.value === value ? <Check className="size-4 text-brand" /> : null}
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
}
