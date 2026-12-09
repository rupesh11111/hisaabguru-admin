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
  packSize: string;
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
  shelfLifeDays: '',
  barcodes: [],
  offData: null,
};

export function formOf(p: ProductDetail): Form {
  return {
    name: p.name,
    category: p.category,
    unit: p.unit,
    packSize: p.packSize ?? '',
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
