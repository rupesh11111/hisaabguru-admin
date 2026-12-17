'use client';

import { useState } from 'react';

import { Checkbox, ConfirmDialog, ErrorNote, Input, Select, Switch } from '@/components/ui';
import { ApiError, catalogOptionsApi } from '@/lib/api';
import type {
  CatalogOption,
  CatalogOptionKind,
  LooseOptionFields,
  SaleStyle,
  ShopType,
} from '@/lib/types';

import { hasLooseFields, KIND_NOUN, SALE_STYLE_OPTIONS, VALUE_EXAMPLE } from './option-kinds';

type LabelDraft = {
  labelHinglish: string;
  labelHindi: string;
  labelEnglish: string;
  sortOrder: string;
  saleStyle: SaleStyle | '';
  allowsFraction: boolean;
  smallUnit: string;
  smallPer: string;
  /** Comma-separated, as typed: "0.25, 0.5, 1, 5". */
  amounts: string;
  shopTypes: string[];
  trackExpiryDefault: boolean;
  trackSerialDefault: boolean;
  gst: GstAnswer;
  hsn: string;
  uqc: string;
};

/** The rates in force; the API refuses any other (`common/tax/gst.ts`). */
const GST_RATES = ['0', '0.25', '1.5', '3', '5', '18', '40'] as const;
type GstAnswer = '' | 'byPrice' | (typeof GST_RATES)[number];
const GST_OPTIONS: { value: GstAnswer; label: string }[] = [
  { value: '', label: 'No suggestion' },
  ...GST_RATES.map((rate) => ({ value: rate, label: `${rate}%` })),
  { value: 'byPrice', label: '5% up to ₹2,500, else 18%' },
];

const EMPTY_LABELS: LabelDraft = {
  labelHinglish: '',
  labelHindi: '',
  labelEnglish: '',
  sortOrder: '',
  saleStyle: '',
  allowsFraction: false,
  smallUnit: '',
  smallPer: '',
  amounts: '',
  shopTypes: [],
  trackExpiryDefault: false,
  trackSerialDefault: false,
  gst: '',
  hsn: '',
  uqc: '',
};

function toDraft(o: CatalogOption): LabelDraft {
  return {
    labelHinglish: o.labelHinglish,
    labelHindi: o.labelHindi,
    labelEnglish: o.labelEnglish,
    sortOrder: String(o.sortOrder),
    saleStyle: o.saleStyle ?? '',
    allowsFraction: o.allowsFraction,
    smallUnit: o.smallUnit ?? '',
    smallPer: o.smallPer === null ? '' : String(o.smallPer),
    amounts: o.amounts.join(', '),
    shopTypes: o.shopTypes,
    trackExpiryDefault: o.trackExpiryDefault,
    trackSerialDefault: o.trackSerialDefault,
    gst: o.gstByPrice ? 'byPrice' : (GST_RATES.find((rate) => Number(rate) === o.gstRate) ?? ''),
    hsn: o.hsn ?? '',
    uqc: o.uqc ?? '',
  };
}

/** Up to six positive numbers with at most three places, or null when the text is not that. */
function parseAmounts(text: string): number[] | null {
  const parts = text
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 6) return null;
  const nums = parts.map((p) => (/^\d{1,6}(\.\d{1,3})?$/.test(p) ? Number(p) : NaN));
  return nums.every((n) => n > 0) ? nums : null;
}

type KindFields = LooseOptionFields & {
  trackExpiryDefault?: boolean;
  trackSerialDefault?: boolean;
  gstRate?: number | null;
  gstByPrice?: boolean;
  hsn?: string | null;
  uqc?: string | null;
};

/** The fields only this kind takes (the API refuses the others), or what is wrong with them. */
function kindFieldsOf(kind: CatalogOptionKind, d: LabelDraft): KindFields | string {
  if (!hasLooseFields(kind)) return {};
  const saleStyle = d.saleStyle || null;
  if (kind === 'CATEGORY') {
    const hsn = d.hsn.trim();
    if (!/^(\d{4}|\d{6}|\d{8})?$/.test(hsn)) return 'HSN is 4, 6 or 8 digits.';
    const byPrice = d.gst === 'byPrice';
    return {
      saleStyle,
      trackExpiryDefault: d.trackExpiryDefault,
      trackSerialDefault: d.trackSerialDefault,
      gstRate: byPrice || d.gst === '' ? null : Number(d.gst),
      gstByPrice: byPrice,
      hsn: hsn || null,
    };
  }
  const amounts = parseAmounts(d.amounts);
  if (!amounts) return 'Amounts: up to 6 numbers separated by commas, like 0.25, 0.5, 1.';
  if (kind === 'PACK') return { saleStyle, amounts };
  const smallUnit = d.smallUnit.trim() || null;
  const per = d.smallPer.trim();
  if ((smallUnit === null) !== (per === '') || (per && !/^\d+$/.test(per))) {
    return 'Small unit needs both its name and how many make one (gram, 1000).';
  }
  const uqc = d.uqc.trim().toUpperCase();
  if (!/^([A-Z]{3})?$/.test(uqc)) return 'GST unit code is 3 letters, like KGS or PCS.';
  return {
    saleStyle,
    uqc: uqc || null,
    allowsFraction: d.allowsFraction,
    smallUnit,
    smallPer: per ? Number(per) : null,
    amounts,
  };
}

const labelsFilled = (d: LabelDraft) =>
  Boolean(d.labelHinglish.trim() && d.labelHindi.trim() && d.labelEnglish.trim());

/** Blank is allowed: on create it lets the server pick, on edit it leaves it alone. */
const sortOrderValid = (d: LabelDraft) => /^\d*$/.test(d.sortOrder.trim());

function toPayload(d: LabelDraft) {
  const sortOrder = d.sortOrder.trim();
  return {
    labelHinglish: d.labelHinglish.trim(),
    labelHindi: d.labelHindi.trim(),
    labelEnglish: d.labelEnglish.trim(),
    sortOrder: sortOrder ? Number(sortOrder) : undefined,
    shopTypes: d.shopTypes,
  };
}

/**
 * Create (`option` null) or edit an option. The value is what items store, so it is set
 * once on create and read-only afterwards; only the labels and sort order change.
 *
 * Mount it only while open: every opening then starts from fresh state.
 */
export function OptionDialog({
  kind,
  option,
  shopTypes,
  onClose,
  onSaved,
}: {
  kind: CatalogOptionKind;
  option: CatalogOption | null;
  shopTypes: ShopType[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const isCategory = kind === 'CATEGORY';
  const noun = KIND_NOUN[kind];
  const [value, setValue] = useState('');
  const [draft, setDraft] = useState<LabelDraft>(option ? toDraft(option) : EMPTY_LABELS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (next: Partial<LabelDraft>) => setDraft((d) => ({ ...d, ...next }));

  const submit = async () => {
    const newValue = value.trim();
    if ((!option && !newValue) || !labelsFilled(draft)) {
      setError(option ? 'All three labels are required.' : 'Value and all three labels are required.');
      return;
    }
    if (!sortOrderValid(draft)) {
      setError('Sort order must be a number');
      return;
    }
    const loose = kindFieldsOf(kind, draft);
    if (typeof loose === 'string') {
      setError(loose);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (option) {
        await catalogOptionsApi.update(option.id, { ...toPayload(draft), ...loose });
        onSaved(`"${option.value}" updated.`);
      } else {
        await catalogOptionsApi.create({
          kind,
          value: newValue,
          ...toPayload(draft),
          ...loose,
        });
        onSaved(`"${newValue}" added.`);
      }
    } catch (err) {
      // An archived row still owns its value, and it is hidden from the default list.
      setError(
        !option && err instanceof ApiError && err.statusCode === 409
          ? `"${newValue}" already exists. If it is not in the list, it is archived — restore it from there.`
          : err instanceof Error
            ? err.message
            : option
              ? 'Could not save the option'
              : 'Could not create the option',
      );
      setSaving(false);
    }
  };

  return (
    <ConfirmDialog
      open
      tone="primary"
      title={option ? `Edit ${noun}` : `New ${noun}`}
      message={
        option
          ? 'The value cannot be changed — it is stored on items. Only the labels can change.'
          : 'The value is stored on items, so it cannot be changed later.'
      }
      confirmLabel={option ? 'Save' : 'Create'}
      loading={saving}
      onConfirm={() => void submit()}
      onCancel={onClose}>
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}>
        {error ? (
          <div className="sm:col-span-2">
            <ErrorNote message={error} />
          </div>
        ) : null}
        <div className="sm:col-span-2">
          {option ? (
            <Input
              label="Value"
              value={option.value}
              readOnly
              className="cursor-not-allowed font-mono opacity-60"
            />
          ) : (
            <Input
              label="Value *"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={VALUE_EXAMPLE[kind]}
              className="font-mono"
            />
          )}
        </div>
        <Input
          label="Label (Hinglish) *"
          value={draft.labelHinglish}
          onChange={(e) => patch({ labelHinglish: e.target.value })}
        />
        <Input
          label="Label (Hindi) *"
          value={draft.labelHindi}
          onChange={(e) => patch({ labelHindi: e.target.value })}
        />
        <Input
          label="Label (English) *"
          value={draft.labelEnglish}
          onChange={(e) => patch({ labelEnglish: e.target.value })}
        />
        <Input
          label="Sort order"
          value={draft.sortOrder}
          inputMode="numeric"
          hint="Lower numbers appear higher in the picker."
          onChange={(e) => patch({ sortOrder: e.target.value })}
        />
        {option?.isSystem ? null : (
          <fieldset className="border-t border-line pt-4 sm:col-span-2">
            <legend className="sr-only">Which shops</legend>
            <p className="text-sm font-semibold text-ink">Which shops are offered it</p>
            <p className="mb-3 text-xs text-muted">
              None ticked means every shop. An item that already holds it is never affected.
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {shopTypes.map((t) => (
                <label key={t.key} className="flex items-center gap-2 text-sm text-ink">
                  <Checkbox
                    checked={draft.shopTypes.includes(t.key)}
                    onChange={() =>
                      patch({
                        shopTypes: draft.shopTypes.includes(t.key)
                          ? draft.shopTypes.filter((k) => k !== t.key)
                          : [...draft.shopTypes, t.key],
                      })
                    }
                    label={t.labelEnglish}
                  />
                  {t.labelEnglish}
                  {t.parentKey === null ? <span className="text-xs text-muted">(group)</span> : null}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {isCategory ? (
          <label className="flex items-start gap-2 border-t border-line pt-4 text-sm text-ink sm:col-span-2">
            <Checkbox
              checked={draft.trackExpiryDefault}
              onChange={() => patch({ trackExpiryDefault: !draft.trackExpiryDefault })}
              label="Track expiry on new items"
            />
            <span>
              <span className="font-semibold">Track expiry on new items</span>
              <span className="block text-xs text-muted">
                For medicines, seeds and pesticides. The shop can still turn it off on an item.
              </span>
            </span>
          </label>
        ) : null}
        {isCategory ? (
          <label className="flex items-start gap-2 text-sm text-ink sm:col-span-2">
            <Checkbox
              checked={draft.trackSerialDefault}
              onChange={() => patch({ trackSerialDefault: !draft.trackSerialDefault })}
              label="Ask IMEI / serial number on new items"
            />
            <span>
              <span className="font-semibold">Ask IMEI / serial number on new items</span>
              <span className="block text-xs text-muted">
                For phones, TVs and batteries. The shop can still turn it off on an item.
              </span>
            </span>
          </label>
        ) : null}
        {isCategory ? <GstFieldsSection draft={draft} patch={patch} /> : null}
        {hasLooseFields(kind) ? (
          <LooseFieldsSection kind={kind} draft={draft} patch={patch} />
        ) : null}
        {/* Enter in a field submits, as it would in any form. */}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </ConfirmDialog>
  );
}

/** What the app offers a GST shop for this category's items, for one tap. */
function GstFieldsSection({
  draft,
  patch,
}: {
  draft: LabelDraft;
  patch: (next: Partial<LabelDraft>) => void;
}) {
  return (
    <>
      <div className="sm:col-span-2 border-t border-line pt-4">
        <p className="text-sm font-semibold text-ink">GST</p>
        <p className="text-xs text-muted">
          Only a suggestion: the shop confirms it, and items already filled never change. Leave it
          empty when the category holds goods of different rates.
        </p>
      </div>
      <Select<GstAnswer>
        label="Usual GST"
        value={draft.gst}
        options={GST_OPTIONS}
        onChange={(gst) => patch({ gst })}
      />
      <Input
        label="HSN code"
        value={draft.hsn}
        inputMode="numeric"
        placeholder="6205"
        hint="4, 6 or 8 digits. Empty when its items have different codes."
        className="font-mono"
        onChange={(e) => patch({ hsn: e.target.value })}
      />
    </>
  );
}

/** How loose goods (khula maal) of this kind sell. */
function LooseFieldsSection({
  kind,
  draft,
  patch,
}: {
  kind: CatalogOptionKind;
  draft: LabelDraft;
  patch: (next: Partial<LabelDraft>) => void;
}) {
  return (
    <>
      <div className="sm:col-span-2 border-t border-line pt-4">
        <p className="text-sm font-semibold text-ink">Loose goods (khula maal)</p>
        <p className="text-xs text-muted">
          {kind === 'CATEGORY'
            ? 'Pre-picks the first question on the app item form. The shop can change it.'
            : kind === 'PACK'
              ? 'A pack the shop buys in. The app suggests these sizes; the shop can type its own.'
              : 'How this unit sells. Every phone reads it on its next load, no release needed.'}
        </p>
      </div>
      <Select<SaleStyle | ''>
        label={kind === 'CATEGORY' ? 'Usually sold' : 'Sold by'}
        value={draft.saleStyle}
        options={SALE_STYLE_OPTIONS}
        onChange={(saleStyle) => patch({ saleStyle })}
      />
      {kind === 'UNIT' ? (
        <div className="flex items-end pb-2">
          <Switch
            label="Sells in parts (tol / naap)"
            hint="On for kg and litre: 0.78 kg can be sold. Off means whole numbers only."
            checked={draft.allowsFraction}
            onChange={(allowsFraction) => patch({ allowsFraction })}
          />
        </div>
      ) : null}
      {kind === 'UNIT' ? (
        <>
          <Input
            label="Small unit"
            value={draft.smallUnit}
            placeholder="gram"
            hint="A unit value from this list. The app shows 49 kg 220 g."
            className="font-mono"
            onChange={(e) => patch({ smallUnit: e.target.value })}
          />
          <Input
            label="Small units in one"
            value={draft.smallPer}
            inputMode="numeric"
            placeholder="1000"
            onChange={(e) => patch({ smallPer: e.target.value })}
          />
          <Input
            label="GST unit code"
            value={draft.uqc}
            placeholder="KGS"
            maxLength={3}
            hint="The government's code, written in the CA's Excel: KGS, LTR, PCS, MTR. Empty is written as OTH."
            className="font-mono uppercase"
            onChange={(e) => patch({ uqc: e.target.value })}
          />
        </>
      ) : null}
      {kind !== 'CATEGORY' ? (
        <div className="sm:col-span-2">
          <Input
            label={kind === 'PACK' ? 'Usual sizes' : 'Sale-sheet chips'}
            value={draft.amounts}
            placeholder={kind === 'PACK' ? '25, 50' : '0.25, 0.5, 1, 5'}
            hint={
              kind === 'PACK'
                ? 'In the item unit (kg, litre, piece). Up to 6.'
                : "In this unit. Shown until a shop's own most-sold amounts take over. Up to 6."
            }
            onChange={(e) => patch({ amounts: e.target.value })}
          />
        </div>
      ) : null}
    </>
  );
}
