import { fmtDateTime } from '@/lib/format';

/**
 * Expiry is compared against `now` as a full timestamp on the server
 * (`sub.expiresAt < now`), so the minute matters — a date alone is not enough.
 *
 * `<input type="datetime-local">` speaks "YYYY-MM-DDTHH:mm" in the *browser's* zone
 * and carries no offset, so both directions must go through the local getters.
 * Slicing the ISO string instead would silently shift the value by the UTC offset.
 */
export function toLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

/**
 * Shortcut presets land on 23:59 local, not on the current clock time — "+30 days"
 * should give the shopkeeper the whole 30th day, not cut them off mid-afternoon.
 */
export function endOfTodayPlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 0, 0);
  return toLocalInputValue(d.toISOString());
}

/** Absolute, zone-labelled rendering so "expires on the 31st" is never ambiguous. */
export function formatWhen(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return fmtDateTime(d);
}
