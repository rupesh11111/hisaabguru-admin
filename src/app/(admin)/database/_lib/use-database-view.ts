'use client';

import { useCallback, useEffect, useState } from 'react';

import type { DataFilter } from '@/components/database/table-data';
import { adminApi } from '@/lib/api';
import type { DatabaseSchema } from '@/lib/types';
import { useUrlState } from '@/lib/use-url-state';

export const SECTIONS = ['tables', 'sql'] as const;
export const TABLE_TABS = ['data', 'columns', 'relations', 'indexes'] as const;
export const OVERVIEW_SORTS = ['name', 'rows', 'size'] as const;
export type TableTab = (typeof TABLE_TABS)[number];
export type OverviewSort = (typeof OVERVIEW_SORTS)[number];

/** Everything that defines what the page shows. Lives in the URL (see useUrlState). */
export const DEFAULT_VIEW = {
  section: 'tables' as string,
  /** Selected table; '' shows the all-tables overview. */
  t: '',
  /** Selected enum; wins over `t` when set. */
  enum: '',
  tab: 'data' as string,
  /** Explorer filter (tables, columns, enums). */
  q: '',
  sort: 'name' as string,
};
export type DatabaseViewState = typeof DEFAULT_VIEW;

const SEARCH_DEBOUNCE_MS = 250;

/**
 * Page state for the Database screen: section, selected table/enum, tab and the explorer
 * filter in the URL; the schema itself; and the one-shot "follow this foreign key" filter,
 * which is not in the URL because it only seeds the grid's own search box.
 */
export function useDatabaseView() {
  const [view, setUrl] = useUrlState(DEFAULT_VIEW, {
    section: SECTIONS,
    tab: TABLE_TABS,
    sort: OVERVIEW_SORTS,
  });

  // The filter box updates instantly (the filter is client-side); the URL follows after a
  // pause. A URL change from elsewhere (back button) is adopted during render.
  const [search, setSearch] = useState(view.q);
  const [syncedQ, setSyncedQ] = useState(view.q);
  if (syncedQ !== view.q) {
    setSyncedQ(view.q);
    setSearch(view.q);
  }
  useEffect(() => {
    if (search === view.q) return;
    const t = setTimeout(() => setUrl({ q: search }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [search, view.q, setUrl]);

  // Schema: "loading" is "the newest request has not settled", derived, never set.
  const [tick, setTick] = useState(0);
  const [loaded, setLoaded] = useState<{ tick: number; schema: DatabaseSchema } | null>(null);
  const [failure, setFailure] = useState<{ tick: number; message: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    adminApi
      .schema()
      .then((schema) => {
        if (!cancelled) setLoaded({ tick, schema });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFailure({
            tick,
            message: err instanceof Error ? err.message : 'Could not load the schema',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);
  const error = failure?.tick === tick ? failure.message : null;
  const refreshing = loaded !== null && loaded.tick !== tick && error === null;
  const reload = useCallback(() => setTick((n) => n + 1), []);

  /**
   * Bumped on every open, so following the same FK twice still resets the grid. The
   * filter only applies while its table is the one selected.
   */
  const [opened, setOpened] = useState<{ table: string; filter?: DataFilter; seq: number }>({
    table: '',
    seq: 0,
  });

  const openTable = useCallback(
    (table: string, filter?: DataFilter) => {
      setOpened((prev) => ({ table, filter, seq: prev.seq + 1 }));
      setUrl({ section: 'tables', t: table, enum: '', tab: 'data' });
    },
    [setUrl],
  );
  const openEnum = useCallback(
    (name: string) => setUrl({ section: 'tables', enum: name, t: '' }),
    [setUrl],
  );
  const openOverview = useCallback(() => setUrl({ t: '', enum: '' }), [setUrl]);

  const openedFor = (table: string) =>
    opened.table === table ? { seq: opened.seq, filter: opened.filter } : { seq: 0 };

  return {
    view,
    setUrl,
    search,
    setSearch,
    schema: loaded?.schema ?? null,
    error,
    refreshing,
    reload,
    openTable,
    openEnum,
    openOverview,
    openedFor,
  };
}
