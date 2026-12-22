'use client';

import { useState } from 'react';

import { useFetch } from './use-fetch';

type Page<T, S> = { items: T[]; nextCursor: string | null; summary?: S };

/**
 * A keyset-paged list with "Load more": the first page through `useFetch` (so loading is
 * derived and old rows stay while a filter reloads), later pages appended. `key` must
 * encode every input `load` reads; a new key starts again from the first page.
 * The summary comes only with the first page, as the API sends it.
 */
export function useCursorPages<T, S = never>(
  key: string,
  load: (cursor?: string) => Promise<Page<T, S>>,
  fallbackError = 'Could not load',
) {
  const first = useFetch(key, () => load(), fallbackError);
  // Pages past the first, remembered with the key they belong to.
  const [more, setMore] = useState<{
    key: string;
    items: T[];
    cursor: string | null;
  } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<{
    key: string;
    message: string;
  } | null>(null);

  const extra = more?.key === key ? more : null;
  const rows = first.data ? [...first.data.items, ...(extra?.items ?? [])] : null;
  const cursor = extra ? extra.cursor : (first.data?.nextCursor ?? null);

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await load(cursor);
      setMore({
        key,
        items: [...(extra?.items ?? []), ...page.items],
        cursor: page.nextCursor,
      });
      setMoreError(null);
    } catch (err) {
      setMoreError({
        key,
        message: err instanceof Error ? err.message : fallbackError,
      });
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    rows,
    summary: first.data?.summary,
    loading: first.loading && first.data === null,
    refreshing: first.loading && first.data !== null,
    error: first.error ?? (moreError?.key === key ? moreError.message : null),
    hasMore: cursor !== null,
    loadingMore,
    loadMore,
    reload: first.reload,
  };
}
