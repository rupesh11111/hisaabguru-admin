'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

/**
 * List-page state (tab, search, filters, sort, page) kept in the URL, so a refresh,
 * the back button and a shared link all reopen the same view.
 *
 * Every key is a string and has a default; a value equal to its default is left out
 * of the URL to keep links short. Unknown values fall back to the default through
 * `allowed`, so a hand-edited URL cannot put a page into a state it cannot render.
 *
 * Any component calling this must sit inside <Suspense> (Next prerendering rule for
 * `useSearchParams`).
 */
export function useUrlState<T extends Record<string, string>>(
  defaults: T,
  allowed: Partial<{ [K in keyof T]: readonly string[] }> = {},
): [T, (patch: Partial<T>) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const state = useMemo(() => {
    const out = { ...defaults };
    for (const key of Object.keys(defaults) as Array<keyof T>) {
      const raw = params.get(key as string);
      if (raw === null) continue;
      const ok = allowed[key];
      if (ok && !ok.includes(raw)) continue;
      out[key] = raw as T[keyof T];
    }
    return out;
    // `defaults` and `allowed` are module constants at every call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const update = useCallback(
    (patch: Partial<T>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === defaults[key]) next.delete(key);
        else next.set(key, value);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params, pathname, router],
  );

  return [state, update];
}
