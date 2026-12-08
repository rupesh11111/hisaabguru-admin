'use client';

import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';

import { Badge, Button, Card, ConfirmDialog, useToast } from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { PlatformRole, UserDetail } from '@/lib/types';

/**
 * SUPER_ADMIN is deliberately absent: it carries the `*` wildcard, and handing that
 * out from a list of buttons is too easy to do by accident. Promote a super admin
 * from the database instead. Demoting one still works — it's just not offered here.
 */
const GRANTABLE_ROLES: PlatformRole[] = ['ADMIN', 'USER'];

export function PlatformRoleCard({
  user,
  isSuper,
  isSelf,
  onChanged,
}: {
  user: UserDetail;
  isSuper: boolean;
  isSelf: boolean;
  onChanged: (user: UserDetail) => void;
}) {
  const toast = useToast();
  const [target, setTarget] = useState<PlatformRole | null>(null);
  const [saving, setSaving] = useState(false);

  const changeRole = async (role: PlatformRole) => {
    if (role === user.platformRole) return;
    setSaving(true);
    try {
      onChanged(await adminApi.changeUserRole(user.id, role));
      toast.success(`Platform role set to ${role} — takes effect on next sign-in.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not change the role');
    } finally {
      setSaving(false);
      setTarget(null);
    }
  };

  return (
    <Card
      title="Platform role"
      subtitle={
        isSelf
          ? 'You cannot change your own role — the API blocks this too.'
          : isSuper
            ? 'Promote / demote — takes effect on next sign-in. SUPER_ADMIN cannot be granted from here.'
            : 'Read-only — changing the role requires a SUPER_ADMIN.'
      }>
      <div className="flex flex-wrap items-center gap-2">
        {GRANTABLE_ROLES.map((role) => (
          <Button
            key={role}
            size="sm"
            variant={user.platformRole === role ? 'primary' : 'secondary'}
            disabled={!isSuper || isSelf || saving}
            onClick={() => {
              if (role !== user.platformRole) setTarget(role);
            }}>
            {user.platformRole === role ? <ShieldCheck /> : null}
            {role}
          </Button>
        ))}
        {user.platformRole === 'SUPER_ADMIN' ? <Badge dot label="Currently SUPER ADMIN" tone="danger" /> : null}
      </div>

      <ConfirmDialog
        open={target !== null}
        title={`Make ${user.phoneNumber} ${target === 'ADMIN' ? 'an ADMIN' : 'a USER'}?`}
        message={
          target === 'ADMIN'
            ? 'ADMIN is a platform role: it reaches across every shop, not one. Takes effect on next sign-in.'
            : 'This takes their platform admin role away. Takes effect on next sign-in.'
        }
        confirmLabel={`Set ${target ?? ''}`}
        tone={target === 'ADMIN' ? 'primary' : 'danger'}
        loading={saving}
        onConfirm={() => {
          if (target) void changeRole(target);
        }}
        onCancel={() => setTarget(null)}
      />
    </Card>
  );
}
