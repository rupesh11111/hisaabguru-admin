'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { adminApi } from '@/lib/api';
import type { ShopListItem } from '@/lib/types';
import { useUrlState } from '@/lib/use-url-state';

export const SORTS = ['newest', 'name', 'bills', 'items', 'members'] as const;
export const ACTIVITY = ['', 'billing', 'idle'] as const;
export const PAGE_SIZES = [25, 50, 100] as const;

/** Everything that defines the list view. Lives in the URL (see useUrlState). */
export const DEFAULT_VIEW = {
  q: '',
  city: '',
  activity: '',
  sort: 'newest',
  page: '1',
  size: '50',
};
export type ShopsView = typeof DEFAULT_VIEW;

/** Keys that narrow the list; changing one sends the user back to page 1. */
export const FILTER_KEYS = ['q', 'city', 'activity'] as const;

const SEARCH_DEBOUNCE_MS = 300;

const COMPARE: Record<string, (a: ShopListItem, b: ShopListItem) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  name: (a, b) => a.shopName.localeCompare(b.shopName),
  bills: (a, b) => b.bills - a.bills,
  items: (a, b) => b.items - a.items,
  members: (a, b) => b.members - a.members,
};

/**
 * The shops list. The endpoint returns every shop with no server-side search, paging
 * or sort yet, so all three happen here over what was loaded.
 */
export function useShopsQuery() {
  const [view, setUrl] = useUrlState(DEFAULT_VIEW, {
    activity: ACTIVITY,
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
    (patch: Partial<ShopsView>) => {
      const narrows = FILTER_KEYS.some((k) => k in patch) || 'size' in patch;
      setUrl(narrows && !('page' in patch) ? { ...patch, page: '1' } : patch);
    },
    [setUrl],
  );

  // Loading is "nothing settled yet" — derived, never set by hand.
  const [shops, setShops] = useState<ShopListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    adminApi
      .listShops()
      .then((list) => {
        if (live) setShops(list);
      })
      .catch((err: unknown) => {
        if (live) setError(err instanceof Error ? err.message : 'Could not load shops');
      });
    return () => {
      live = false;
    };
  }, []);
  const loading = shops === null && error === null;

  const cities = useMemo(
    () =>
      [...new Set((shops ?? []).map((s) => s.city.trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [shops],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = (shops ?? []).filter((s) => {
      if (
        q &&
        !(
          s.shopName.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.ownerName.toLowerCase().includes(q) ||
          (s.owner?.phoneNumber ?? '').includes(q) ||
          (s.owner?.name ?? '').toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      if (view.city && s.city.trim() !== view.city) return false;
      if (view.activity === 'billing' && s.bills === 0) return false;
      if (view.activity === 'idle' && s.bills > 0) return false;
      return true;
    });
    return out.sort(COMPARE[view.sort] ?? COMPARE.newest);
  }, [shops, search, view.city, view.activity, view.sort]);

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
    total: shops?.length ?? null,
    matched: filtered.length,
    rows,
    page,
    size,
    cities,
    loading,
    error,
  };
}
