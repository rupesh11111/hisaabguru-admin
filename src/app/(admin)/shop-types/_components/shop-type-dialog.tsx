'use client';

import { useState } from 'react';

import { ConfirmDialog, ErrorNote, Input, Select, Switch } from '@/components/ui';
import { shopTypesApi } from '@/lib/api';
import type { ShopType } from '@/lib/types';

import { featureHint, featureLabel } from './features';

/** Create (`type` null) or edit. Mount it only while open, so each opening starts fresh. */
export function ShopTypeDialog({
  type,
  groups,
  features,
  onClose,
  onSaved,
}: {
  type: ShopType | null;
  groups: ShopType[];
  features: string[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const isGroup = type !== null && type.parentKey === null;
  const [key, setKey] = useState(type?.key ?? '');
  const [draft, setDraft] = useState({
    parentKey: type?.parentKey ?? groups[0]?.key ?? '',
    labelHinglish: type?.labelHinglish ?? '',
    labelHindi: type?.labelHindi ?? '',
    labelEnglish: type?.labelEnglish ?? '',
    icon: type?.icon ?? 'storefront',
    sortOrder: type ? String(type.sortOrder) : '',
  });
  const [on, setOn] = useState<string[]>(type?.features ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (next: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...next }));
  const fromGroup = isGroup ? [] : (groups.find((g) => g.key === draft.parentKey)?.features ?? []);

  const submit = async () => {
    const labels = {
      labelHinglish: draft.labelHinglish.trim(),
      labelHindi: draft.labelHindi.trim(),
      labelEnglish: draft.labelEnglish.trim(),
    };
    const sort = draft.sortOrder.trim();
    if (Object.values(labels).some((l) => !l)) return setError('All three labels are required.');
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(key)) {
      return setError('Key: small letters, digits and _ only, like pet_shop.');
    }
    if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(draft.icon)) {
      return setError('Icon: a Material Icons name, like shopping-basket.');
    }
    if (!/^\d*$/.test(sort)) return setError('Sort order must be a number');
    const body = {
      ...labels,
      icon: draft.icon,
      features: on,
      sortOrder: sort ? Number(sort) : undefined,
      ...(isGroup ? {} : { parentKey: draft.parentKey }),
    };
    setSaving(true);
    setError(null);
    try {
      if (type) await shopTypesApi.update(type.key, body);
      else await shopTypesApi.create({ ...body, key, parentKey: draft.parentKey });
      onSaved(`"${labels.labelEnglish}" ${type ? 'updated' : 'added'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the shop type');
      setSaving(false);
    }
  };

  return (
    <ConfirmDialog
      open
      tone="primary"
      title={type ? `Edit ${type.labelEnglish}` : 'New shop type'}
      message={
        isGroup
          ? 'A group is internal. Its features apply to every shop type in it.'
          : type
            ? `${type.shops} shops are of this type. A change reaches them on their next load.`
            : 'The key is stored on shops, so it cannot be changed later.'
      }
      confirmLabel={type ? 'Save' : 'Create'}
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
        <Input
          label="Key *"
          value={key}
          readOnly={type !== null}
          placeholder="pet_shop"
          className={type ? 'cursor-not-allowed font-mono opacity-60' : 'font-mono'}
          onChange={(e) => setKey(e.target.value)}
        />
        {isGroup ? null : (
          <Select<string>
            label="Group"
            value={draft.parentKey}
            options={groups.map((g) => ({ value: g.key, label: g.labelEnglish }))}
            onChange={(parentKey) => patch({ parentKey })}
          />
        )}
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
          label="Icon"
          value={draft.icon}
          hint="A Material Icons name. The app shows a shop if it does not have it."
          className="font-mono"
          onChange={(e) => patch({ icon: e.target.value.trim() })}
        />
        <Input
          label="Sort order"
          value={draft.sortOrder}
          inputMode="numeric"
          hint="The first 8 show at once; the rest are behind “Show more”."
          onChange={(e) => patch({ sortOrder: e.target.value })}
        />
        <div className="flex flex-col gap-3 border-t border-line pt-4 sm:col-span-2">
          <p className="text-sm font-semibold text-ink">What it switches on in the app</p>
          {features.map((f) => {
            const inherited = fromGroup.includes(f);
            return (
              <Switch
                key={f}
                label={featureLabel(f)}
                hint={inherited ? 'On for the whole group.' : featureHint(f)}
                checked={inherited || on.includes(f)}
                disabled={inherited}
                onChange={(checked) =>
                  setOn((list) => (checked ? [...list, f] : list.filter((x) => x !== f)))
                }
              />
            );
          })}
        </div>
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </ConfirmDialog>
  );
}
