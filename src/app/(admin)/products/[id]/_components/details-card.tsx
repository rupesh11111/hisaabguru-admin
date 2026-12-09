'use client';

import { Card, Input } from '@/components/ui';
import type { CatalogOption } from '@/lib/types';

import { PACK_SIZE_MAX, SHELF_LIFE_MAX, shelfLifeValid, type Form } from './form';

export function DetailsCard({
  form,
  baseline,
  catalog,
  onChange,
}: {
  form: Form;
  baseline: Form;
  /** Null while loading or after a failed load. */
  catalog: { categories: CatalogOption[]; units: CatalogOption[] } | null;
  onChange: (next: Partial<Form>) => void;
}) {
  return (
    <Card
      title="Details"
      subtitle="This master data is shown to every shop when it scans the barcode.">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input
            label="Product name *"
            value={form.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="Parle-G Biscuit 100g"
          />
        </div>
        <OptionSelect
          label="Category *"
          value={form.category}
          saved={baseline.category}
          options={catalog?.categories ?? null}
          onChange={(category) => onChange({ category })}
        />
        <OptionSelect
          label="Unit *"
          value={form.unit}
          saved={baseline.unit}
          options={catalog?.units ?? null}
          onChange={(unit) => onChange({ unit })}
        />
        <Input
          label="Pack size"
          value={form.packSize}
          onChange={(e) => onChange({ packSize: e.target.value })}
          placeholder="100 g"
          maxLength={PACK_SIZE_MAX}
          hint="How much is in one pack. Unit says how the item is counted."
        />
        <Input
          label="Shelf life (days)"
          inputMode="numeric"
          value={form.shelfLifeDays}
          onChange={(e) => onChange({ shelfLifeDays: e.target.value.replace(/[^0-9]/g, '') })}
          placeholder="e.g. 180"
          error={shelfLifeValid(form.shelfLifeDays) ? undefined : `Between 1 and ${SHELF_LIFE_MAX} days`}
          hint="Optional. Suggests the expiry date to shops when they buy this item; each shop can change it."
        />
      </div>
    </Card>
  );
}

/**
 * Picker over the fixed list that still tolerates rows predating it.
 *
 * A value outside the active list (legacy text like "1 kg", or an archived option)
 * stays selectable as an old value: otherwise the browser would show the first option
 * while the form still held the old text, and fixing an unrelated field would be
 * blocked or would change this one silently. `saved` keeps it available after the
 * admin moves away, so they can move back.
 */
function OptionSelect({
  label,
  value,
  saved,
  options,
  onChange,
}: {
  label: string;
  value: string;
  saved: string;
  /** Null while loading or after a failed load. */
  options: CatalogOption[] | null;
  onChange: (next: string) => void;
}) {
  const active = new Set(options?.map((o) => o.value));
  const old = [...new Set([value, saved])].filter((v) => v.trim() && !active.has(v));
  const isOld = options !== null && value !== '' && !active.has(value);

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={options === null}
        className={
          'h-[38px] rounded-lg border bg-surface px-3 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:opacity-50 ' +
          (isOld ? 'border-accent/60' : 'border-line')
        }>
        <option value="">— select —</option>
        {old.map((v) => (
          <option key={v} value={v}>
            {/* Until the list is in, nothing is known to be old. */}
            {options === null ? v : `${v} (old value)`}
          </option>
        ))}
        {options?.map((o) => (
          <option key={o.id} value={o.value}>
            {o.labelEnglish}
          </option>
        ))}
      </select>
      {isOld ? (
        <span className="text-xs text-accent-deep">
          Old value, not in the list. You can keep it or pick one from the list.
        </span>
      ) : null}
    </label>
  );
}
