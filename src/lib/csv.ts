/**
 * CSV that Excel opens correctly and safely: RFC 4180 quoting, CRLF rows, and a BOM so
 * Hindi names and ₹ read as UTF-8.
 *
 * Shops and customers type the text admins export, so a cell starting with = + - @ (or a
 * tab / CR) is prefixed with `'`, or Excel would run it as a formula ("CSV injection",
 * e.g. `=HYPERLINK(...)`). A plain number (`-50`, `12.5`) is no formula and is left as it
 * is, so a negative balance stays a number. Same rule as the API's `reports/export/csv.ts`.
 */
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  const s = FORMULA_START.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): string {
  return `\uFEFF${[headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`;
}
