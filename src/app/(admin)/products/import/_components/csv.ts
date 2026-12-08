import { BarcodeLookupError, assertScannableBarcode } from '@/lib/openfoodfacts';
import type { BulkImportRowResult, UpsertProductInput } from '@/lib/types';

export const SAMPLE = `name,category,unit,barcodes,pack size
Parle-G Biscuit 100g,Biscuits,packet,8901719101083,100 g
Coca Cola Can 330ml,Beverages,can,049000006346|8901234567894,330 ml`;

export type ParsedRow = UpsertProductInput & { line: number; error?: string };

/**
 * Why this row must not be sent. A blank name fails DTO validation, which rejects the
 * whole batch. A blank category or unit would pass and quietly become the server's
 * fallback, so the admin gets to fill it in first.
 */
export function rowProblem(r: ParsedRow): string | undefined {
  if (r.error) return r.error;
  const missing = [
    !r.name.trim() && 'name',
    !r.category.trim() && 'category',
    !r.unit.trim() && 'unit',
  ].filter(Boolean);
  return missing.length > 0 ? `${missing.join(', ')} empty` : undefined;
}

/** What the server turned a row's text into, so a mapped row isn't mistaken for as-typed. */
export function describeMapped(mapped: BulkImportRowResult['mapped']): string | undefined {
  if (!mapped) return undefined;
  const parts = [
    mapped.category && `Category: "${mapped.category.from}" → "${mapped.category.to}"`,
    mapped.unit && `Unit: "${mapped.unit.from}" → "${mapped.unit.to}"`,
    mapped.packSize && `Pack size: "${mapped.packSize}"`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

/**
 * CSV parser for the paste box.
 *
 * Deliberately small: this consumes a sheet an admin exported, not arbitrary CSV.
 * It handles quoted fields (so "Biscuit, 100g" survives) but not embedded newlines —
 * a row is always one line, which keeps error messages pointing at real line numbers.
 */
export function parseCsv(text: string): ParsedRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        // A doubled quote inside a quoted field is a literal quote.
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current);
    return out.map((c) => c.trim());
  };

  const header = splitLine(lines[0] ?? '').map((h) => h.toLowerCase());
  const hasHeader = header.includes('name');
  const cols = hasHeader
    ? {
        name: header.indexOf('name'),
        category: header.indexOf('category'),
        unit: header.indexOf('unit'),
        barcodes: header.indexOf('barcodes'),
        packSize: header.findIndex((h) => /^pack[ _]?size$/.test(h)),
      }
    : // Last, not beside unit: a headerless sheet from before this column stays valid.
      { name: 0, category: 1, unit: 2, barcodes: 3, packSize: 4 };

  const body = hasHeader ? lines.slice(1) : lines;

  return body.map((line, i) => {
    const cells = splitLine(line);
    const at = (idx: number) => (idx >= 0 ? (cells[idx] ?? '') : '');
    const lineNo = i + (hasHeader ? 2 : 1);

    const rawBarcodes = at(cols.barcodes)
      .split(/[|;\s]+/)
      .map((b) => b.trim())
      .filter(Boolean);

    let error: string | undefined;
    const barcodes: string[] = [];
    for (const raw of rawBarcodes) {
      try {
        barcodes.push(assertScannableBarcode(raw));
      } catch (err) {
        // Flagged locally so the admin can fix it before spending an API call.
        error = err instanceof BarcodeLookupError ? err.message : `Invalid barcode ${raw}`;
      }
    }
    if (!error && !at(cols.name)) error = 'name column is empty';

    return {
      line: lineNo,
      name: at(cols.name),
      category: at(cols.category),
      unit: at(cols.unit),
      packSize: at(cols.packSize),
      barcodes,
      error,
    };
  });
}
