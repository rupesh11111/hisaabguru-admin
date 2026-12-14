import type { CatalogOption } from './types';

const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });

/**
 * A quantity as a shopkeeper reads it: "49 kg 220 gram", never 49.22. The small part
 * comes from the unit list (`smallUnit` × `smallPer`, admin data), so a unit added later
 * needs no code. Without a small unit, or for a whole count, it is the number and unit.
 */
export function fmtQty(qty: number, unit: string, units: CatalogOption[]): string {
  const option = units.find((u) => u.value === unit);
  const per = option?.smallUnit ? option.smallPer : null;
  if (!per || Number.isInteger(qty)) return `${nf.format(qty)} ${unit}`;

  const small = Math.round((qty % 1) * per);
  const whole = Math.trunc(qty);
  // Rounding the small part can make a whole one (0.9999 kg is 1000 gram).
  if (small >= per) return `${nf.format(whole + 1)} ${unit}`;
  if (whole === 0) return `${nf.format(small)} ${option!.smallUnit}`;
  return `${nf.format(whole)} ${unit} ${nf.format(small)} ${option!.smallUnit}`;
}
