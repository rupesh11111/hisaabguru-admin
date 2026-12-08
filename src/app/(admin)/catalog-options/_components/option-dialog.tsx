'use client';

import { useState } from 'react';

import { ConfirmDialog, ErrorNote, Input } from '@/components/ui';
import { ApiError, catalogOptionsApi } from '@/lib/api';
import type { CatalogOption, CatalogOptionKind } from '@/lib/types';

type LabelDraft = {
  labelHinglish: string;
  labelHindi: string;
  labelEnglish: string;
  sortOrder: string;
};

const EMPTY_LABELS: LabelDraft = {
  labelHinglish: '',
  labelHindi: '',
  labelEnglish: '',
  sortOrder: '',
};

function toDraft(o: CatalogOption): LabelDraft {
  return {
    labelHinglish: o.labelHinglish,
    labelHindi: o.labelHindi,
    labelEnglish: o.labelEnglish,
    sortOrder: String(o.sortOrder),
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
  onClose,
  onSaved,
}: {
  kind: CatalogOptionKind;
  option: CatalogOption | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const isCategory = kind === 'CATEGORY';
  const noun = isCategory ? 'category' : 'unit';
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
    setSaving(true);
    setError(null);
    try {
      if (option) {
        await catalogOptionsApi.update(option.id, toPayload(draft));
        onSaved(`"${option.value}" updated.`);
      } else {
        await catalogOptionsApi.create({ kind, value: newValue, ...toPayload(draft) });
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
              placeholder={isCategory ? 'Biscuits' : 'packet'}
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
        {/* Enter in a field submits, as it would in any form. */}
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </ConfirmDialog>
  );
}
