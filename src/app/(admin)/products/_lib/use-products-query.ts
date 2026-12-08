'use client';

import { useCallback, useEffect, useState } from 'react';

import { adminApi } from '@/lib/api';
import type { ProductListPage, ProductListParams } from '@/lib/types';
import { useUrlState } from '@/lib/use-url-state';

export const SCOPES = ['local', 'global', 'rejected', 'all'] as const;
export const SOURCES = ['', 'upstream', 'shop', 'admin', 'import'] as const;
export const PRESENCE = ['', 'yes', 'no'] as const;
export const ARCHIVED = ['active', 'archived', 'all'] as const;
export const SORTS = ['name', 'newest', 'updated', 'shops'] as const;
export const PAGE_SIZES = [25, 50, 100] as const;

/** Everything that defines the list view. Lives in the URL (see useUrlState). */
export const DEFAULT_VIEW = {
  // Local first: reviewing what is not yet global is the job this page exists for.
  scope: 'local' as string,
  q: '',
  source: '',
  category: '',
  barcode: '',
  photo: '',
  archived: 'active',
  sort: 'name',
  page: '1',
  size: '50',
};
export type ProductView = typeof DEFAULT_VIEW;

/** Keys that narrow the list; changing one sends the user back to page 1. */
export const FILTER_KEYS = ['q', 'source', 'category', 'barcode', 'photo', 'archived'] as const;

const SEARCH_DEBOUNCE_MS = 300;

const presence = (v: string) => (v === '' ? undefined : v === 'yes');

function toParams(view: ProductView): ProductListParams {
  const size = Number(view.size);
  const page = Math.max(1, Number(view.page) || 1);
  return {
    query: view.q.trim() || undefined,
    scope: view.scope === 'all' ? undefined : (view.scope as ProductListParams['scope']),
    source: (view.source || undefined) as ProductListParams['source'],
    category: view.category || undefined,
    hasBarcode: presence(view.barcode),
    hasPhoto: presence(view.photo),
    archived: view.archived as ProductListParams['archived'],
    sort: view.sort as ProductListParams['sort'],
    limit: size,
    offset: (page - 1) * size,
  };
}

/**
 * The products list: view state in the URL, a debounced search box, and fetching that
 * cancels any request a newer one has replaced.
 */
export function useProductsQuery() {
  const [view, setUrl] = useUrlState(DEFAULT_VIEW, {
    scope: SCOPES,
    source: SOURCES,
    barcode: PRESENCE,
    photo: PRESENCE,
    archived: ARCHIVED,
    sort: SORTS,
    size: PAGE_SIZES.map(String),
  });

  // The box updates instantly; the URL (and so the request) follows after a pause.
  // When the URL's `q` changes from elsewhere (back button, Clear), the box follows it,
  // adjusted during render rather than in an effect.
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
    (patch: Partial<ProductView>) => {
      const narrows = FILTER_KEYS.some((k) => k in patch) || 'scope' in patch || 'size' in patch;
      setUrl(narrows && !('page' in patch) ? { ...patch, page: '1' } : patch);
    },
    [setUrl],
  );

  // Each settled response remembers which request it answered, so "loading" is simply
  // "the newest request has not settled yet" — derived, never set by hand. The old page
  // stays in `data` meanwhile, so the table does not blank out between pages.
  const [reloadTick, setReloadTick] = useState(0);
  const requestKey = `${JSON.stringify(toParams(view))}#${reloadTick}`;
  const [result, setResult] = useState<{ key: string; page: ProductListPage } | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const params = JSON.parse(requestKey.slice(0, requestKey.lastIndexOf('#'))) as ProductListParams;
    adminApi
      .listProducts(params, ctrl.signal)
      .then((page) => setResult({ key: requestKey, page }))
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        setFailure({
          key: requestKey,
          message: err instanceof Error ? err.message : 'Could not load products',
        });
      });
    // A newer request replaces this one; its late answer must not land.
    return () => ctrl.abort();
  }, [requestKey]);

  const reload = useCallback(() => setReloadTick((n) => n + 1), []);
  const error = failure?.key === requestKey ? failure.message : null;
  const loading = result?.key !== requestKey && error === null;

  return { view, setView, search, setSearch, data: result?.page ?? null, loading, error, reload };
}
