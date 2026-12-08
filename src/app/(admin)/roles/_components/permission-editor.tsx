'use client';

import { Save, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import {
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  SearchInput,
  cn,
  useToast,
} from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { ApiRole, PermissionCatalog } from '@/lib/types';

const nf = new Intl.NumberFormat('en-IN');

/**
 * One role's permission set. Role and permissions are resolved from the DB on every
 * request (root CLAUDE.md), so a save takes effect for everyone holding the role at
 * once — not at their next sign-in.
 */
export function PermissionEditor({
  role,
  catalog,
  onClose,
  onSaved,
}: {
  role: ApiRole;
  catalog: PermissionCatalog;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState<Set<string>>(() => new Set(role.permissions));
  const [filter, setFilter] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const original = useMemo(() => new Set(role.permissions), [role.permissions]);
  const added = [...selected].filter((k) => !original.has(k));
  const removed = [...original].filter((k) => !selected.has(k));
  const dirty = added.length + removed.length > 0;
  const holders = role.usersCount + role.membershipsCount;

  const label = useMemo(
    () => new Map(catalog.permissions.map((p) => [p.key, p.label])),
    [catalog.permissions],
  );

  const groups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return catalog.groups;
    return catalog.groups
      .map((g) => ({
        ...g,
        permissions: g.permissions.filter(
          (p) =>
            p.key.toLowerCase().includes(q) ||
            p.label.toLowerCase().includes(q) ||
            g.category.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.permissions.length > 0);
  }, [catalog.groups, filter]);

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const save = async () => {
    setSaving(true);
    try {
      await adminApi.setRolePermissions(role.id, [...selected]);
      toast.success(`Permissions for "${role.label}" saved.`);
      setConfirming(false);
      onSaved();
    } catch (err) {
      // The API refuses to let you grant a permission you don't hold yourself.
      setConfirming(false);
      toast.error(err instanceof Error ? err.message : 'Could not save permissions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-24">
      <Card flush className="overflow-hidden">
        <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
          <SearchInput
            value={filter}
            onChange={setFilter}
            placeholder="Filter permissions"
            className="lg:max-w-sm lg:flex-1"
          />
          <p className="tnum text-sm text-muted lg:ml-auto">
            <span className="font-semibold text-ink">{selected.size}</span> of{' '}
            {catalog.permissions.length} selected
          </p>
        </div>
      </Card>

      {groups.length === 0 ? (
        <Card>
          <EmptyState title="No permissions match" description="Try another filter." />
        </Card>
      ) : (
        groups.map((group) => {
          const on = group.permissions.filter((p) => selected.has(p.key)).length;
          const allOn = on === group.permissions.length;
          return (
            <Card
              key={group.category}
              title={group.category}
              subtitle={`${on} of ${group.permissions.length} granted`}
              actions={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setSelected((prev) => {
                      const next = new Set(prev);
                      for (const p of group.permissions) {
                        if (allOn) next.delete(p.key);
                        else next.add(p.key);
                      }
                      return next;
                    })
                  }>
                  {allOn ? 'Clear all' : 'Select all'}
                </Button>
              }>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {group.permissions.map((p) => {
                  const checked = selected.has(p.key);
                  const changed = checked !== original.has(p.key);
                  return (
                    <label
                      key={p.key}
                      className={cn(
                        'flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition',
                        checked
                          ? 'border-brand/40 bg-brand-tint/50'
                          : 'border-line bg-surface hover:bg-ground',
                      )}>
                      <span className="mt-0.5">
                        <Checkbox label={p.label} checked={checked} onChange={() => toggle(p.key)} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="block text-sm font-semibold text-ink">{p.label}</span>
                          {changed ? (
                            <Badge tone={checked ? 'ok' : 'danger'} label={checked ? 'Added' : 'Removed'} />
                          ) : null}
                        </span>
                        <span className="block truncate font-mono text-xs text-muted">{p.key}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </Card>
          );
        })
      )}

      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-3 shadow-lg">
        <p className="text-sm text-muted">
          {dirty ? (
            <>
              <span className="font-semibold text-ok">+{added.length}</span>{' '}
              <span className="font-semibold text-danger">−{removed.length}</span> unsaved
              {holders > 0 ? ` · applies to ${nf.format(holders)} holder${holders === 1 ? '' : 's'} at once` : ''}
            </>
          ) : (
            'No changes'
          )}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            <X />
            {dirty ? 'Discard' : 'Close'}
          </Button>
          <Button
            onClick={() => (holders > 0 ? setConfirming(true) : void save())}
            loading={saving}
            disabled={!dirty}>
            {saving ? null : <Save />}
            Save permissions
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Change permissions for "${role.label}"?`}
        message={`${nf.format(role.usersCount)} user${role.usersCount === 1 ? '' : 's'} and ${nf.format(role.membershipsCount)} shop membership${role.membershipsCount === 1 ? '' : 's'} hold this role. The change applies on their next request, not at token expiry.`}
        confirmLabel="Save permissions"
        tone="primary"
        loading={saving}
        onConfirm={() => void save()}
        onCancel={() => setConfirming(false)}>
        <ul className="max-h-48 overflow-y-auto text-sm">
          {added.map((k) => (
            <li key={k} className="text-ok">
              + {label.get(k) ?? k} <span className="font-mono text-xs text-muted">{k}</span>
            </li>
          ))}
          {removed.map((k) => (
            <li key={k} className="text-danger">
              − {label.get(k) ?? k} <span className="font-mono text-xs text-muted">{k}</span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </div>
  );
}
