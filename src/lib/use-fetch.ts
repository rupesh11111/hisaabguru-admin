'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Load-on-mount for pages whose endpoint has no paging: overview, plans, roles,
 * referrals, app release. Same rule as `products/_lib/use-products-query.ts`: each
 * settled answer remembers the request it answered, so `loading` is derived ("the
 * newest request has not settled") and never set from an effect body. The previous
 * data stays on screen while a reload runs.
 *
 * `key` must encode every input `load` reads; a new key (or `reload()`) refetches.
 */
export function useFetch<T>(key: string, load: () => Promise<T>, fallbackError = 'Could not load') {
  const [tick, setTick] = useState(0);
  const requestKey = `${key}#${tick}`;
  const [result, setResult] = useState<{ key: string; data: T } | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);

  useEffect(() => {
    let live = true;
    load()
      .then((data) => {
        if (live) setResult({ key: requestKey, data });
      })
      .catch((err: unknown) => {
        if (live) {
          setFailure({
            key: requestKey,
            message: err instanceof Error ? err.message : fallbackError,
          });
        }
      });
    // A newer request replaces this one; its late answer must not land.
    return () => {
      live = false;
    };
    // `requestKey` encodes everything `load` reads (see the contract above).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  const error = failure?.key === requestKey ? failure.message : null;
  const loading = result?.key !== requestKey && error === null;

  return { data: result?.data ?? null, loading, error, reload };
}
