import { cn } from './cn';

export type BadgeTone = 'neutral' | 'accent' | 'ok' | 'danger';

// `ok` is the brand green, so `accent` has to be the gold — otherwise the two tones
// are indistinguishable and a badge stops carrying meaning.
const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-ground text-muted border-line',
  accent: 'bg-accent-tint text-accent-deep border-accent/40',
  ok: 'bg-ok-tint text-ok border-ok/30',
  danger: 'bg-danger-tint text-danger border-danger/30',
};

const DOTS: Record<BadgeTone, string> = {
  neutral: 'bg-muted',
  accent: 'bg-accent-deep',
  ok: 'bg-ok',
  danger: 'bg-danger',
};

export function Badge({
  label,
  tone = 'neutral',
  dot = false,
}: {
  label: string;
  tone?: BadgeTone;
  /** A leading status dot, for state badges (Global, Pending…). */
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold',
        TONES[tone],
      )}>
      {dot ? <span className={cn('size-1.5 rounded-full', DOTS[tone])} /> : null}
      {label}
    </span>
  );
}
