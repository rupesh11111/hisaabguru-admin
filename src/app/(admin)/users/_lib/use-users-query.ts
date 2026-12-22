'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { adminApi } from '@/lib/api';
import type { UserListItem } from '@/lib/types';
import { useUrlState } from '@/lib/use-url-state';

export const ROLE_TABS = ['all', 'admins', 'users'] as const;
export const STATUSES = ['', 'ACTIVE', 'TRIAL', 'EXPIRED', 'CANCELLED'] as const;
export const OWNERSHIP = ['', 'owner', 'member', 'none'] as const;
export const SORTS = [
  'newest',
  'active',
  'name',
  'phone',
  'shops',
  'memberships',
  'expiry',
] as const;
export const PAGE_SIZES = [25, 50, 100] as const;

/** Everything that defines the list view. Lives in the URL (see useUrlState). */
export const DEFAULT_VIEW = {
  role: 'all' as string,
  q: '',
  tier: '',
  status: '',
  shops: '',
  sort: 'newest',
  page: '1',
  size: '50',
};
export type UsersView = typeof DEFAULT_VIEW;

/** Keys that narrow the list; changing one sends the user back to page 1. */
export const FILTER_KEYS = ['q', 'tier', 'status', 'shops'] as const;

const SEARCH_DEBOUNCE_MS = 300;

const isAdmin = (u: UserListItem) => u.platformRole === 'ADMIN' || u.platformRole === 'SUPER_ADMIN';

/** Lifetime (no expiry) sorts after every dated plan. */
const expiryKey = (u: UserListItem) => u.subscriptionExpiresAt ?? '9999';

/** Never seen sorts after everyone who was. */
const activeKey = (u: UserListItem) => u.lastActiveAt ?? '';

/** A user with no name sorts after every named one. */
const nameKey = (u: UserListItem) =>
  (u.name?.trim() || u.billName?.trim())?.toLocaleLowerCase() || '\uffff';

const COMPARE: Record<string, (a: UserListItem, b: UserListItem) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  active: (a, b) => activeKey(b).localeCompare(activeKey(a)),
  name: (a, b) => nameKey(a).localeCompare(nameKey(b)),
  phone: (a, b) => a.phoneNumber.localeCompare(b.phoneNumber),
  shops: (a, b) => b.shopsOwned - a.shopsOwned,
  memberships: (a, b) => b.memberships - a.memberships,
  expiry: (a, b) => expiryKey(a).localeCompare(expiryKey(b)),
};

/**
 * The users list. The endpoint returns every user with no server-side search, paging
 * or sort yet, so all three happen here over what was loaded.
 */
export function useUsersQuery() {
  const [view, setUrl] = useUrlState(DEFAULT_VIEW, {
    role: ROLE_TABS,
    status: STATUSES,
    shops: OWNERSHIP,
    sort: SORTS,
    size: PAGE_SIZES.map(String),
  });

  // The box filters instantly; the URL follows after a pause. When the URL's `q`
  // changes from elsewhere (back button, Clear), the box follows it during render.
  const [search, setSearch] = useState(view.q);
  const [syncedQ, setSyncedQ] = useState(view.q);
  if (syncedQ !== view.q) {
    setSyncedQ(view.q);
    setSearch(view.q);
  }
  useEffect(() => {
    if (search === view.q) return;
    const t = setTimeout(() => setUrl({ q: search, page: '1' }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [search, view.q, setUrl]);

  const setView = useCallback(
    (patch: Partial<UsersView>) => {
      const narrows = FILTER_KEYS.some((k) => k in patch) || 'role' in patch || 'size' in patch;
      setUrl(narrows && !('page' in patch) ? { ...patch, page: '1' } : patch);
    },
    [setUrl],
  );

  // Loading is "nothing settled yet" — derived, never set by hand.
  const [users, setUsers] = useState<UserListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    adminApi
      .listUsers()
      .then((list) => {
        if (live) setUsers(list);
      })
      .catch((err: unknown) => {
        if (live) setError(err instanceof Error ? err.message : 'Could not load users');
      });
    return () => {
      live = false;
    };
  }, []);
  const loading = users === null && error === null;

  const all = useMemo(() => users ?? [], [users]);

  const tiers = useMemo(
    () => [...new Set(all.map((u) => u.subscriptionTier))].sort((a, b) => a.localeCompare(b)),
    [all],
  );

  const roleCounts = useMemo(
    () =>
      users === null
        ? null
        : {
            all: all.length,
            admins: all.filter(isAdmin).length,
            users: all.filter((u) => !isAdmin(u)).length,
          },
    [users, all],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = all.filter((u) => {
      if (view.role === 'admins' && !isAdmin(u)) return false;
      if (view.role === 'users' && isAdmin(u)) return false;
      if (
        q &&
        ![u.phoneNumber, u.platformRole, u.name, u.billName, u.email, u.primaryShop?.shopName].some(
          (field) => (field ?? '').toLowerCase().includes(q),
        )
      ) {
        return false;
      }
      if (view.tier && u.subscriptionTier !== view.tier) return false;
      if (view.status && u.subscriptionStatus !== view.status) return false;
      if (view.shops === 'owner' && u.shopsOwned === 0) return false;
      if (view.shops === 'member' && (u.shopsOwned > 0 || u.memberships === 0)) return false;
      if (view.shops === 'none' && (u.memberships > 0 || u.shopsOwned > 0)) return false;
      return true;
    });
    return out.sort(COMPARE[view.sort] ?? COMPARE.newest);
  }, [all, search, view.role, view.tier, view.status, view.shops, view.sort]);

  const size = Number(view.size);
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  // A narrowed list can leave the URL's page past the end; show the last one instead.
  const page = Math.min(Math.max(1, Number(view.page) || 1), pages);
  const rows = filtered.slice((page - 1) * size, page * size);

  return {
    view,
    setView,
    search,
    setSearch,
    roleCounts,
    matched: filtered.length,
    rows,
    page,
    size,
    tiers,
    loading,
    error,
  };
}
