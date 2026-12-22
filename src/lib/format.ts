/**
 * Date-and-time as the rest of HisaabGuru shows it: 12-hour with am/pm.
 *
 * `toLocaleString()` with no options follows the browser's locale, which gives a 24-hour
 * clock for en-GB and most of Europe. The zone stays the browser's own.
 */
const DATE_TIME = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  hour12: true,
});

const RELATIVE = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const STEPS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "2 days ago" for list columns; pair it with `fmtDateTime` in a title for the exact time. */
export function fmtRelative(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  const d = iso instanceof Date ? iso : new Date(iso);
  const seconds = (d.getTime() - Date.now()) / 1000;
  if (Number.isNaN(seconds)) return '—';
  for (const [unit, size] of STEPS) {
    if (Math.abs(seconds) >= size) return RELATIVE.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export function fmtDateTime(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return DATE_TIME.format(d);
}

const LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  'hi-Latn': 'Hinglish',
};

/** The app's language codes in words; an unknown code is shown as it is. */
export function fmtLanguage(code: string | null | undefined): string {
  if (!code) return '—';
  return LANGUAGES[code] ?? code;
}
