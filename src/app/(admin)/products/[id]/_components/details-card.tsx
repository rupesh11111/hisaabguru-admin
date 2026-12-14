'use client';

import { Card, Input, Select } from '@/components/ui';
import type { CatalogOption } from '@/lib/types';

import {
  PACK_SIZE_MAX,
  SHELF_LIFE_MAX,
  pairValid,
  quantityValid,
  shelfLifeValid,
  type Form,
} from './form';

export function DetailsCard({
  form,
  baseline,
  catalog,
  onChange,
}: {
  form: Form;
  baseline: Form;
  /** Null while loading or after a failed load. */
  catalog: {
    categories: CatalogOption[];
    units: CatalogOption[];
    packs: CatalogOption[];
  } | null;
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
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Input
            label="One piece holds"
            inputMode="decimal"
            value={form.contentQty}
            onChange={(e) => onChange({ contentQty: e.target.value.replace(/[^0-9.]/g, '') })}
            placeholder="300"
            error={
              pairValid(form.contentQty, form.contentUnit) ? undefined : 'A number and its unit'
            }
            hint="Optional. What one piece contains (300 ml). Unit above says how it is counted."
          />
          <Select<string>
            label="Unit"
            value={form.contentUnit}
            options={[{ value: '', label: '—' }, ...contentUnitsOf(catalog?.units ?? [])]}
            onChange={(contentUnit) => onChange({ contentUnit })}
          />
        </div>
        {form.contentQty.trim() === '' && (form.packSize || baseline.packSize) ? (
          <Input
            label="Pack size (old text)"
            value={form.packSize}
            onChange={(e) => onChange({ packSize: e.target.value })}
            maxLength={PACK_SIZE_MAX}
            hint="Free text from before. Fill the number and unit instead; the API writes this from them."
          />
        ) : null}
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

      <div className="mt-6 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <p className="text-sm font-semibold text-ink">Loose goods (khula maal)</p>
          <p className="text-xs text-muted">
            A shop that adds this product starts with this pack (Bori 50 kg). Only new shops get
            it; shops already stocking it keep their own.
          </p>
        </div>
        <Select<string>
          label="Bought in"
          value={form.defaultPackName}
          options={[
            { value: '', label: '— loose only —' },
            ...packOptions(catalog?.packs ?? [], form.defaultPackName),
          ]}
          onChange={(defaultPackName) =>
            onChange(defaultPackName ? { defaultPackName } : { defaultPackName, defaultPackQty: '' })
          }
        />
        <Input
          label={`One pack holds (${form.unit || 'unit'})`}
          inputMode="decimal"
          value={form.defaultPackQty}
          disabled={!form.defaultPackName}
          onChange={(e) => onChange({ defaultPackQty: e.target.value.replace(/[^0-9.]/g, '') })}
          placeholder={suggestedSize(catalog?.packs ?? [], form.defaultPackName)}
          error={
            !quantityValid(form.defaultPackQty)
              ? 'A positive number, up to 3 places'
              : form.defaultPackName && !form.defaultPackQty.trim()
                ? 'How much one pack holds'
                : undefined
          }
        />
      </div>
    </Card>
  );
}

/**
 * Units a piece's content is written in: those that sell in parts and their small parts
 * (kg, gram, litre, ml). Data-driven, so a unit an admin adds shows up here too.
 */
function contentUnitsOf(units: CatalogOption[]) {
  const small = new Set(units.map((u) => u.smallUnit).filter(Boolean));
  return units
    .filter((u) => u.allowsFraction || small.has(u.value))
    .map((u) => ({ value: u.value, label: u.value }));
}

/** The PACK list, plus a stored name no longer in it so the select can still show it. */
function packOptions(packs: CatalogOption[], current: string) {
  const options = packs.map((p) => ({ value: p.value, label: p.labelHinglish }));
  return current && !packs.some((p) => p.value === current)
    ? [{ value: current, label: `${current} (old)` }, ...options]
    : options;
}

function suggestedSize(packs: CatalogOption[], name: string): string {
  const sizes = packs.find((p) => p.value === name)?.amounts ?? [];
  return sizes.length ? `e.g. ${sizes.join(' or ')}` : '';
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
