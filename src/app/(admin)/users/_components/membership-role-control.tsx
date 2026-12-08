'use client';

import { Lock } from 'lucide-react';
import { useState } from 'react';

import { Badge, useToast } from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { ApiRole } from '@/lib/types';

export const OWNER_ROLE_KEY = 'OWNER';

/**
 * Per-membership shop role.
 *
 * The API refuses to touch an OWNER membership, and refuses to grant OWNER, pointing
 * at an ownership-transfer flow that does not exist yet. Rather than let the admin
 * click into a guaranteed 403, the control is locked with that reason shown.
 */
export function MembershipRoleControl({
  shopId,
  shopName,
  userId,
  currentRole,
  options,
  onChanged,
}: {
  shopId: string;
  shopName: string;
  userId: string;
  currentRole: string | null;
  options: ApiRole[];
  onChanged: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  if (currentRole === OWNER_ROLE_KEY) {
    return (
      <span title="The backend has no ownership transfer flow yet" className="inline-flex items-center gap-1.5">
        <Badge label="OWNER" tone="accent" />
        <Lock className="size-3.5 text-muted" aria-label="Locked" />
      </span>
    );
  }

  const change = async (roleKey: string) => {
    if (!roleKey || roleKey === currentRole) return;
    setSaving(true);
    try {
      await adminApi.updateMembershipRole(shopId, userId, roleKey);
      toast.success(`Role in ${shopName} set to ${options.find((r) => r.key === roleKey)?.label ?? roleKey}.`);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not change the membership role');
    } finally {
      setSaving(false);
    }
  };

  return (
    <select
      aria-label={`Role in ${shopName}`}
      value={currentRole ?? ''}
      disabled={saving || options.length === 0}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => void change(e.target.value)}
      className="h-8 rounded-lg border border-line bg-surface px-2 text-[13px] font-semibold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:opacity-50">
      {currentRole === null ? <option value="">— no role —</option> : null}
      {options.map((r) => (
        <option key={r.id} value={r.key}>
          {r.label}
        </option>
      ))}
    </select>
  );
}
