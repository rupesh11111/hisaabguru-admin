import type { CatalogOptionKind, SaleStyle } from '@/lib/types';

export const KIND_NOUN: Record<CatalogOptionKind, string> = {
  CATEGORY: 'category',
  UNIT: 'unit',
  PACK: 'pack',
};

export const KIND_PLURAL: Record<CatalogOptionKind, string> = {
  CATEGORY: 'categories',
  UNIT: 'units',
  PACK: 'packs',
};

/** The app shows these as ⚖️ Tol, 🫗 Naap, 🔢 Gin. */
export const SALE_STYLE_LABEL: Record<SaleStyle, string> = {
  WEIGHT: 'Tol (weight)',
  VOLUME: 'Naap (volume)',
  COUNT: 'Gin (count)',
};

export const SALE_STYLE_OPTIONS: ReadonlyArray<{ value: SaleStyle | ''; label: string }> = [
  { value: '', label: '— none —' },
  { value: 'WEIGHT', label: SALE_STYLE_LABEL.WEIGHT },
  { value: 'VOLUME', label: SALE_STYLE_LABEL.VOLUME },
  { value: 'COUNT', label: SALE_STYLE_LABEL.COUNT },
];
