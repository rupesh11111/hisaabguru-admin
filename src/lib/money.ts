/**
 * Platform money (plan prices, wallet, payments, invoices, autopay) is integer paise in
 * the API and rupees with the ₹ sign on screen, INR only. Every amount is shown through
 * `inr()` and every typed amount is read through `parseRupees()`; neither goes through a
 * float, so 199.50 never turns into 19949 paise.
 */

/** Indian grouping on a string of digits: 123456 → 1,23,456. */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return `${head},${digits.slice(-3)}`;
}

/** '₹399', '₹249.50', '₹1,23,456', '-₹50'. A value that is not whole paise shows '—'. */
export function inr(paise: number): string {
  if (!Number.isSafeInteger(paise)) return '—';
  const abs = Math.abs(paise);
  const rupees = groupIndian(String(Math.floor(abs / 100)));
  const rest = abs % 100;
  const body = rest === 0 ? rupees : `${rupees}.${String(rest).padStart(2, '0')}`;
  return `${paise < 0 ? '-' : ''}₹${body}`;
}

/** Paise as the plain rupee text an input starts from: 19950 → '199.50', 39900 → '399'. */
export function paiseToInput(paise: number): string {
  const abs = Math.abs(paise);
  const rest = abs % 100;
  const rupees = String(Math.floor(abs / 100));
  return `${paise < 0 ? '-' : ''}${rest === 0 ? rupees : `${rupees}.${String(rest).padStart(2, '0')}`}`;
}

export type ParsedRupees =
  | { ok: true; /** Normalised text: no commas, no leading zeros, e.g. '-1000.5'. */ rupees: string; paise: number }
  | { ok: false };

// Plain digits, or grouped the Western (1,234,567) or Indian (12,34,567) way.
const INTEGER = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})$/;
const FRACTION = /^\d{1,2}$/;
// 13 digits of rupees keeps paise far inside Number.MAX_SAFE_INTEGER.
const MAX_RUPEE_DIGITS = 13;

/**
 * Reads what a person typed as rupees. Accepts '1000', '1,000', '1,00,000', '199.5',
 * '199.50' and, only with `allowNegative`, a leading '-'. Refuses '', '.', '1e3', '0x10',
 * '100.567', 'Infinity' and anything else that is not plainly an amount.
 */
export function parseRupees(
  text: string,
  { allowNegative = false }: { allowNegative?: boolean } = {},
): ParsedRupees {
  let s = text.trim();
  let negative = false;
  if (s.startsWith('-')) {
    if (!allowNegative) return { ok: false };
    negative = true;
    s = s.slice(1);
  }
  const dot = s.indexOf('.');
  const intPart = dot === -1 ? s : s.slice(0, dot);
  const fracPart = dot === -1 ? '' : s.slice(dot + 1);
  if (!INTEGER.test(intPart)) return { ok: false };
  if (dot !== -1 && !FRACTION.test(fracPart)) return { ok: false };

  const digits = intPart.replace(/,/g, '').replace(/^0+(?=\d)/, '');
  if (digits.length > MAX_RUPEE_DIGITS) return { ok: false };
  // Both parts are short digit strings, so Number() is exact and so is the arithmetic.
  const magnitude = Number(digits) * 100 + Number(fracPart.padEnd(2, '0'));
  const paise = negative && magnitude !== 0 ? -magnitude : magnitude;
  const rupees = `${paise < 0 ? '-' : ''}${digits}${fracPart ? `.${fracPart}` : ''}`;
  return { ok: true, rupees, paise };
}

/**
 * Shop money: a shop's bills, udhaar, stock and books are rupees (`Decimal(12,2)`) in the
 * API, sent as a number or a numeric string. Never pass it to `inr()`, which takes paise.
 * '₹1,250', '₹249.50', '-₹80'; anything that is not a number shows '—'.
 */
export function rupees(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return '—';
  return inr(Math.round(n * 100));
}
