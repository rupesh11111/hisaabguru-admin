'use client';

import { useEffect, useState } from 'react';

const SEARCH_DEBOUNCE_MS = 250;

/**
 * A search box backed by a URL param: the box updates instantly, the URL follows after
 * a pause. When the URL value changes from elsewhere (back button, Clear) the box
 * follows it, adjusted during render rather than in an effect. Same rule as
 * `products/_lib/use-products-query.ts`.
 */
export function useUrlSearch(urlValue: string, commit: (q: string) => void) {
  const [search, setSearch] = useState(urlValue);
  const [synced, setSynced] = useState(urlValue);
  if (synced !== urlValue) {
    setSynced(urlValue);
    setSearch(urlValue);
  }
  useEffect(() => {
    if (search === urlValue) return;
    const t = setTimeout(() => commit(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [search, urlValue, commit]);
  return [search, setSearch] as const;
}
