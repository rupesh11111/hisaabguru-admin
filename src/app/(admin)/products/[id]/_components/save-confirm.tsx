'use client';

import { ConfirmDialog, Input } from '@/components/ui';
import type { ProductDetail } from '@/lib/types';

import type { Form } from './form';

/**
 * The save confirmation. For an existing product it lists exactly what changes and,
 * per shop, whether the correction reaches it — a catalog edit is cross-tenant, so the
 * admin sees its reach before it happens, not after.
 */
export function SaveConfirm({
  open,
  isNew,
  form,
  changes,
  stockedBy,
  reason,
  onReason,
  overrideCustomized,
  onOverrideCustomized,
  saving,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  isNew: boolean;
  form: Form;
  changes: string[];
  stockedBy: ProductDetail['stockedBy'];
  reason: string;
  onReason: (v: string) => void;
  overrideCustomized: boolean;
  onOverrideCustomized: (v: boolean) => void;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      tone="primary"
      title={isNew ? 'Create product?' : 'Save changes?'}
      message={
        isNew
          ? `"${form.name.trim()}" will be added to the global catalog, and every shop will see it when scanning the barcode.`
          : 'This master data is shown to every shop. Review what is changing below.'
      }
      confirmLabel={isNew ? 'Yes, create' : 'Yes, save'}
      loading={saving}
      onConfirm={onConfirm}
      onCancel={onCancel}>
      {isNew ? (
        <ul className="flex flex-col gap-1 rounded-lg border border-line bg-ground p-3 text-sm text-ink">
          <li>Name: {form.name.trim()}</li>
          <li>Category: {form.category.trim()}</li>
          <li>Unit: {form.unit.trim()}</li>
          <li>Pack size: {form.packSize.trim() || 'None'}</li>
          <li>Shelf life: {form.shelfLifeDays.trim() ? `${form.shelfLifeDays} days` : 'None'}</li>
          <li>Barcodes: {form.barcodes.length > 0 ? form.barcodes.join(', ') : 'None'}</li>
        </ul>
      ) : changes.length > 0 ? (
        <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto">
          <ul className="flex list-disc flex-col gap-1 rounded-lg border border-line bg-ground p-3 pl-7 text-sm text-ink">
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>

          {stockedBy.length > 0 ? (
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">
                Effect on each shop
              </p>
              {/* Showing each shop's own value beside the new one is the point: it
                  is what lets the admin tell a typo from a deliberate rename. */}
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-ground text-sm">
                {stockedBy.map((sh) => {
                  const skipped =
                    sh.nameCustomized || sh.categoryCustomized || sh.unitCustomized;
                  return (
                    <li
                      key={sh.shopId}
                      className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                      <span className="font-semibold text-ink">{sh.shopName}</span>
                      {skipped && !overrideCustomized ? (
                        <span className="text-xs text-muted">
                          &quot;{sh.name}&quot; — customised by the shop,{' '}
                          <span className="font-semibold text-accent-deep">will be skipped</span>
                        </span>
                      ) : (
                        <span className="text-xs text-muted">
                          &quot;{sh.name}&quot; →{' '}
                          <span className="font-semibold text-ok">{form.name.trim()}</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {stockedBy.some(
            (sh) => sh.nameCustomized || sh.categoryCustomized || sh.unitCustomized,
          ) ? (
            <label className="flex items-start gap-2 rounded-lg border border-accent/40 bg-accent-tint p-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 accent-brand"
                checked={overrideCustomized}
                onChange={(e) => onOverrideCustomized(e.target.checked)}
              />
              <span>
                <span className="block font-semibold text-ink">
                  Also overwrite shops that customised it
                </span>
                <span className="block text-xs text-muted">
                  Use only when it is a typo, not a rename. Recorded as <code>forced</code> in
                  the audit log.
                </span>
              </span>
            </label>
          ) : null}

          <Input
            label="Reason"
            value={reason}
            onChange={(e) => onReason(e.target.value)}
            placeholder="Typo fix, packaging change…"
            hint="Shown in the audit log."
          />
        </div>
      ) : (
        <p className="rounded-lg border border-line bg-ground p-3 text-sm text-muted">
          No changes detected.
        </p>
      )}
    </ConfirmDialog>
  );
}
