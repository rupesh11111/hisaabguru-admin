import type { CatalogOptionKind, SaleStyle } from '@/lib/types';

export const KIND_NOUN: Record<CatalogOptionKind, string> = {
  CATEGORY: 'category',
  UNIT: 'unit',
  PACK: 'pack',
  SIZE: 'size',
  COLOUR: 'colour',
};

export const KIND_PLURAL: Record<CatalogOptionKind, string> = {
  CATEGORY: 'categories',
  UNIT: 'units',
  PACK: 'packs',
  SIZE: 'sizes',
  COLOUR: 'colours',
};

export const KIND_TAB: Record<CatalogOptionKind, string> = {
  CATEGORY: 'Categories',
  UNIT: 'Units',
  PACK: 'Packs',
  SIZE: 'Sizes',
  COLOUR: 'Colours',
};

export const KINDS = Object.keys(KIND_TAB) as CatalogOptionKind[];

export const VALUE_EXAMPLE: Record<CatalogOptionKind, string> = {
  CATEGORY: 'Biscuits',
  UNIT: 'packet',
  PACK: 'bag',
  SIZE: 'XL',
  COLOUR: 'Red',
};

/** Sizes and colours are only words; the others also say how loose goods sell. */
export const hasLooseFields = (kind: CatalogOptionKind) => kind !== 'SIZE' && kind !== 'COLOUR';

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
