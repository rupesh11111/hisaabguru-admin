import type { BadgeTone } from '@/components/ui';
import type { ProductSource, ProductVerification } from '@/lib/types';

/**
 * How a catalog row's state reads everywhere in the panel: list, detail, merge dialog.
 * Verified rows are prefilled into every shop, so the panel calls them Global.
 */
export const PRODUCT_STATUS: Record<ProductVerification, { label: string; tone: BadgeTone }> = {
  verified: { label: 'Global', tone: 'ok' },
  provisional: { label: 'Pending', tone: 'accent' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

/** The status badge for a row, telling a machine's "Global" apart from an admin's. */
export function productStatus(p: {
  verification: ProductVerification;
  autoVerified?: boolean;
}): { label: string; tone: BadgeTone } {
  const base = PRODUCT_STATUS[p.verification];
  return p.verification === 'verified' && p.autoVerified
    ? { ...base, label: 'Global · Auto' }
    : base;
}

export const PRODUCT_SOURCE_LABEL: Record<ProductSource, string> = {
  openfoodfacts: 'Open*Facts',
  barcodereport: 'barcodereport',
  upcitemdb: 'upcitemdb',
  shop: 'Shop',
  admin: 'Admin',
  import: 'Import',
};
