import type { BadgeTone } from '@/components/ui';
import type {
  CatalogOption,
  ProductDetail,
  ProductSource,
  ProductVerification,
} from '@/lib/types';

export type Json = Record<string, unknown>;

export type Form = {
  name: string;
  category: string;
  unit: string;
  /** Old free text, used only while the pair below is blank. */
  packSize: string;
  /** "Ek piece me kitna": a number as typed and a unit value. */
  contentQty: string;
  contentUnit: string;
  /** The pack a shop adopting this product starts with: a PACK value and its size. */
  defaultPackName: string;
  defaultPackQty: string;
  /** Whole days, blank for none. Only a suggestion: each shop can change its own. */
  shelfLifeDays: string;
  barcodes: string[];
  offData: Json | null;
};

export const SHELF_LIFE_MAX = 3650;

/** Blank, or a whole number of days the API accepts. */
export function shelfLifeValid(text: string): boolean {
  if (text.trim() === '') return true;
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= SHELF_LIFE_MAX;
}

/** The API's limit. OFF text can run longer, and a prefill must not fail the save. */
export const PACK_SIZE_MAX = 40;

export const EMPTY_FORM: Form = {
  name: '',
  category: '',
  unit: 'piece',
  packSize: '',
  contentQty: '',
  contentUnit: '',
  defaultPackName: '',
  defaultPackQty: '',
  shelfLifeDays: '',
  barcodes: [],
  offData: null,
};

/** Blank, or a positive number with at most three places (0.5, 300). */
export function quantityValid(text: string): boolean {
  const t = text.trim();
  return t === '' || (/^\d{1,6}(\.\d{1,3})?$/.test(t) && Number(t) > 0);
}

/** A number and a unit go together; one without the other is not a size. */
export const pairValid = (qty: string, unit: string) =>
  quantityValid(qty) && (qty.trim() === '') === (unit.trim() === '');

export function formOf(p: ProductDetail): Form {
  return {
    name: p.name,
    category: p.category,
    unit: p.unit,
    packSize: p.packSize ?? '',
    contentQty: p.contentQty == null ? '' : String(p.contentQty),
    contentUnit: p.contentUnit ?? '',
    defaultPackName: p.defaultPackName ?? '',
    defaultPackQty: p.defaultPackQty == null ? '' : String(p.defaultPackQty),
    shelfLifeDays: p.defaultShelfLifeDays ? String(p.defaultShelfLifeDays) : '',
    barcodes: p.barcodes,
    offData: p.openFoodFactsData,
  };
}

/**
 * Maps an upstream category onto the fixed list. Blank only when `Uncategorised` is
 * itself unavailable, so the form never holds a value the picker cannot show.
 */
export function matchCategory(upstream: string | undefined, options: CatalogOption[]): string {
  const find = (text: string) =>
    options.find((o) =>
      [o.value, o.labelEnglish].some((v) => v.toLowerCase() === text),
    )?.value;
  const wanted = upstream?.trim().toLowerCase();
  return (wanted ? find(wanted) : undefined) ?? find('uncategorised') ?? '';
}

/** What actually differs from the last saved state — the point of the save dialog. */
export function diffForm(form: Form, baseline: Form): string[] {
  const out: string[] = [];
  if (form.name !== baseline.name) out.push(`Name: "${baseline.name}" → "${form.name}"`);
  if (form.category !== baseline.category) {
    out.push(`Category: "${baseline.category}" → "${form.category}"`);
  }
  if (form.unit !== baseline.unit) out.push(`Unit: "${baseline.unit}" → "${form.unit}"`);
  if (form.packSize !== baseline.packSize) {
    out.push(`Pack size: "${baseline.packSize}" → "${form.packSize}"`);
  }
  const content = (f: Form) => (f.contentQty ? `${f.contentQty} ${f.contentUnit}` : 'none');
  if (content(form) !== content(baseline)) {
    out.push(`One piece holds: ${content(baseline)} → ${content(form)}`);
  }
  const pack = (f: Form) =>
    f.defaultPackName ? `${f.defaultPackName} ${f.defaultPackQty} ${f.unit}` : 'none';
  if (pack(form) !== pack(baseline)) {
    out.push(`Default pack for new shops: ${pack(baseline)} → ${pack(form)}`);
  }
  if (form.shelfLifeDays !== baseline.shelfLifeDays) {
    out.push(`Shelf life: "${baseline.shelfLifeDays || 'none'}" → "${form.shelfLifeDays || 'none'}" days`);
  }

  const added = form.barcodes.filter((b) => !baseline.barcodes.includes(b));
  const removed = baseline.barcodes.filter((b) => !form.barcodes.includes(b));
  if (added.length) out.push(`Barcodes add: ${added.join(', ')}`);
  if (removed.length) out.push(`Barcodes remove: ${removed.join(', ')}`);

  const before = baseline.offData ? 'cached' : 'empty';
  const after = form.offData ? 'cached' : 'empty';
  if (before !== after) out.push(`OpenFoodFacts data: ${before} → ${after}`);
  else if (JSON.stringify(form.offData) !== JSON.stringify(baseline.offData)) {
    out.push('OpenFoodFacts data refreshed');
  }
  return out;
}

export {
  PRODUCT_SOURCE_LABEL as SOURCE_LABEL,
  PRODUCT_STATUS as STATUS,
  productStatus,
} from '@/lib/product-labels';
