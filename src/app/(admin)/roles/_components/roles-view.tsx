'use client';

import { ArrowLeft, KeyRound, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorNote,
  FilterSelect,
  PageHeader,
  SearchInput,
  Skeleton,
  useToast,
} from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { ApiRole } from '@/lib/types';
import { useUrlState } from '@/lib/use-url-state';

import { useFetch } from '@/lib/use-fetch';
import { useUrlSearch } from '@/lib/use-url-search';
import { NewRoleDialog } from './new-role-dialog';
import { PermissionEditor } from './permission-editor';
import { roleColumns, type RoleAction } from './role-columns';

const TYPES = ['', 'system', 'custom'] as const;
const SORTS = ['priority', 'name', 'permissions', 'users'] as const;

const DEFAULT_VIEW = {
  q: '',
  type: '',
  sort: 'priority',
  /** Id of the role open in the permission editor; blank shows the list. */
  edit: '',
};

const nf = new Intl.NumberFormat('en-IN');

export function RolesView() {
  const toast = useToast();
  const [view, setView] = useUrlState(DEFAULT_VIEW, { type: TYPES, sort: SORTS });
  const commitSearch = useCallback((q: string) => setView({ q }), [setView]);
  const [search, setSearch] = useUrlSearch(view.q, commitSearch);

  const { data, loading, error, reload } = useFetch(
    'roles',
    async () => {
      const [roles, catalog] = await Promise.all([
        adminApi.listRoles(),
        adminApi.permissionCatalog(),
      ]);
      return { roles, catalog };
    },
    'Could not load roles',
  );
  const roles = useMemo(() => data?.roles ?? [], [data]);
  const catalog = data?.catalog ?? null;

  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApiRole | null>(null);
  const [deleting, setDeleting] = useState(false);

  const rows = useMemo(() => {
    const q = view.q.trim().toLowerCase();
    const out = roles.filter(
      (r) =>
        (!view.type || (view.type === 'system') === r.isSystem) &&
        (!q || r.label.toLowerCase().includes(q) || r.key.toLowerCase().includes(q)),
    );
    out.sort((a, b) =>
      view.sort === 'name'
        ? a.label.localeCompare(b.label)
        : view.sort === 'permissions'
          ? b.permissions.length - a.permissions.length
          : view.sort === 'users'
            ? b.usersCount + b.membershipsCount - (a.usersCount + a.membershipsCount)
            : a.priority - b.priority,
    );
    return out;
  }, [roles, view.q, view.type, view.sort]);

  const onAction = useCallback(
    (action: RoleAction, r: ApiRole) => {
      if (action === 'edit') setView({ edit: r.id });
      else setDeleteTarget(r);
    },
    [setView],
  );
  const columns = useMemo(
    () => roleColumns(catalog?.permissions.length ?? null, onAction),
    [catalog, onAction],
  );

  const removeRole = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteRole(deleteTarget.id);
      toast.success(`Role "${deleteTarget.label}" deleted.`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteTarget(null);
      toast.error(err instanceof Error ? err.message : 'Could not delete the role');
    } finally {
      setDeleting(false);
    }
  };

  // ----- Permission editor -----
  if (view.edit) {
    const role = roles.find((r) => r.id === view.edit);
    const close = () => setView({ edit: '' });
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title={role ? `${role.label} permissions` : 'Role permissions'}
          description={
            role ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                <span className="font-mono">{role.key}</span>
                {role.isSystem ? <Badge label="System" tone="accent" /> : null}
                <span>
                  · <span className="tnum">{nf.format(role.usersCount)}</span> users ·{' '}
                  <span className="tnum">{nf.format(role.membershipsCount)}</span> memberships
                </span>
              </span>
            ) : (
              'Choose what this role may do.'
            )
          }
          actions={
            <Button variant="secondary" onClick={close}>
              <ArrowLeft />
              All roles
            </Button>
          }
        />
        {error ? <ErrorNote message={error} /> : null}
        {role && catalog ? (
          <PermissionEditor
            // Remounts after a reload, so the checkboxes restart from what the API holds.
            key={`${role.id}:${role.permissions.join(',')}`}
            role={role}
            catalog={catalog}
            onClose={close}
            onSaved={() => {
              reload();
              close();
            }}
          />
        ) : data && !loading ? (
          <Card>
            <EmptyState
              icon={<KeyRound />}
              title="Role not found"
              description="It may have been deleted, or the link is out of date."
              action={<Button onClick={close}>Back to roles</Button>}
            />
          </Card>
        ) : !error ? (
          <Card>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 9 }, (_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    );
  }

  // ----- List -----
  const narrowed = Boolean(view.q || view.type);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Roles"
        description={
          data ? (
            <>
              <span className="tnum">{nf.format(roles.length)}</span> roles ·{' '}
              <span className="tnum">{nf.format(catalog?.permissions.length ?? 0)}</span>{' '}
              permissions. System roles can be renamed but not deleted.
            </>
          ) : (
            'Role → permissions mapping. System roles can be renamed but not deleted.'
          )
        }
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus />
            New role
          </Button>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <Card flush className="overflow-hidden">
        <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search role name or key"
            className="lg:max-w-sm lg:flex-1"
          />
          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect
              label="Type"
              value={view.type}
              onChange={(type) => setView({ type })}
              options={[
                { value: '', label: 'Any' },
                { value: 'system', label: 'System' },
                { value: 'custom', label: 'Custom' },
              ]}
            />
            {narrowed ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setView({ q: '', type: '' });
                }}>
                <RotateCcw />
                Clear
              </Button>
            ) : null}
          </div>
          <div className="lg:ml-auto">
            <FilterSelect
              label="Sort"
              value={view.sort}
              onChange={(sort) => setView({ sort })}
              options={[
                { value: 'priority', label: 'Priority' },
                { value: 'name', label: 'Name A–Z' },
                { value: 'permissions', label: 'Most permissions' },
                { value: 'users', label: 'Most holders' },
              ]}
            />
          </div>
        </div>

        <div className="border-t border-line">
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(r) => r.id}
            loading={loading && !data}
            refreshing={loading && !!data}
            skeletonRows={5}
            sortKey={view.sort}
            onSort={(sort) => setView({ sort })}
            onRowClick={(r) => setView({ edit: r.id })}
            empty={
              <EmptyState
                icon={<KeyRound />}
                title={narrowed ? 'No roles match' : 'No roles yet'}
                description={narrowed ? 'Try another search, or clear the filters.' : undefined}
              />
            }
          />
        </div>
      </Card>

      {creating ? (
        <NewRoleDialog
          onCancel={() => setCreating(false)}
          onCreated={(role) => {
            setCreating(false);
            reload();
            setView({ edit: role.id });
          }}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this role?"
        message={`"${deleteTarget?.label ?? ''}" will be deleted. Users and memberships that have this role must be reassigned first.`}
        loading={deleting}
        onConfirm={() => void removeRole()}
        onCancel={() => setDeleteTarget(null)}>
        {deleteTarget && deleteTarget.usersCount + deleteTarget.membershipsCount > 0 ? (
          <ErrorNote
            message={`Still held by ${nf.format(deleteTarget.usersCount)} users and ${nf.format(deleteTarget.membershipsCount)} memberships — the API will refuse until they are reassigned.`}
          />
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
