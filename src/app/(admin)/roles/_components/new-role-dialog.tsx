'use client';

import { useState } from 'react';

import { ConfirmDialog, Input, useToast } from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { ApiRole } from '@/lib/types';

const KEY = /^[A-Z][A-Z0-9_]*$/;

/** Mounted only while open, so every opening starts with an empty form. */
export function NewRoleDialog({
  onCancel,
  onCreated,
}: {
  onCancel: () => void;
  onCreated: (role: ApiRole) => void;
}) {
  const toast = useToast();
  const [key, setKey] = useState('');
  const [label, setLabel] = useState('');
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const normalisedKey = key.trim().toUpperCase();
  const keyError = !normalisedKey
    ? 'Required.'
    : KEY.test(normalisedKey)
      ? undefined
      : 'Letters, digits and underscores, starting with a letter.';
  const labelError = label.trim() ? undefined : 'Required.';

  const create = async () => {
    setTried(true);
    if (keyError || labelError) return;
    setSaving(true);
    try {
      const role = await adminApi.createRole({ key: normalisedKey, label: label.trim() });
      toast.success(`Role "${role.label}" created. Now choose its permissions.`);
      onCreated(role);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create the role');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title="New role"
      message="A role starts with no permissions; you choose them next."
      confirmLabel="Create role"
      tone="primary"
      loading={saving}
      onConfirm={() => void create()}
      onCancel={onCancel}>
      <div className="flex flex-col gap-4">
        <Input
          label="Key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="STOCK_MANAGER"
          className="font-mono"
          error={tried ? keyError : undefined}
          hint="Uppercase, underscore separated. Cannot be changed later."
        />
        <Input
          label="Label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Stock manager"
          error={tried ? labelError : undefined}
        />
      </div>
    </ConfirmDialog>
  );
}
