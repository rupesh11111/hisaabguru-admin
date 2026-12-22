import type { ReactNode } from 'react';

import { cn } from './cn';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, string> = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-lg',
};

/** "Ramesh Kumar Sharma" → "RS"; no name → null, and the avatar shows a dash. */
function initialsOf(name: string | null | undefined): string | null {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  const first = words.at(0)?.at(0);
  if (!first) return null;
  const last = words.length > 1 ? (words.at(-1)?.at(0) ?? '') : '';
  return (first + last).toUpperCase();
}

/**
 * A person's photo, else their initials on the brand tint. Plain `<img>`: photo hosts
 * are open-ended, so `next/image` would need every host listed at build time.
 */
export function Avatar({
  name,
  photoUrl,
  size = 'sm',
}: {
  name?: string | null;
  photoUrl?: string | null;
  size?: Size;
}) {
  const initials = initialsOf(name);
  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt=""
        className={cn('shrink-0 rounded-full border border-line object-cover', SIZES[size])}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold',
        initials ? 'bg-brand-tint text-brand-deep' : 'bg-surface-alt text-muted',
        SIZES[size],
      )}>
      {initials ?? '–'}
    </span>
  );
}

/**
 * Who someone is, the same way on every page: avatar, name (or a muted "No name",
 * since the name is optional in the app) and a second line, usually the phone.
 */
export function Person({
  name,
  photoUrl,
  sub,
  size = 'sm',
  billName,
}: {
  name?: string | null;
  photoUrl?: string | null;
  sub?: ReactNode;
  size?: Size;
  /** The name their shop prints on bills, shown (and marked so) when `name` is blank. */
  billName?: string | null;
}) {
  const own = name?.trim();
  const fromBill = own ? undefined : billName?.trim();
  const shown = own || fromBill;
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={shown} photoUrl={photoUrl} size={size} />
      <span className="block min-w-0">
        <span
          className={cn('block truncate', shown ? 'font-semibold text-ink' : 'italic text-muted')}>
          {shown || 'No name'}
          {fromBill ? (
            <span
              className="ml-1.5 text-[11px] font-normal text-muted"
              title="They gave no name; this is what their shop prints on bills.">
              on bills
            </span>
          ) : null}
        </span>
        {sub ? <span className="block truncate text-xs text-muted">{sub}</span> : null}
      </span>
    </span>
  );
}
