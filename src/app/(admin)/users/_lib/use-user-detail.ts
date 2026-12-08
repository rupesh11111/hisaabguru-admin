'use client';

import { useCallback, useEffect, useState } from 'react';

import { adminApi, plansApi, subscriptionsApi } from '@/lib/api';
import type {
  ApiRole,
  SubscriptionHistoryEntry,
  SubscriptionPlan,
  UserDetail,
  UserSubscription,
} from '@/lib/types';

export type UserBundle = {
  user: UserDetail;
  subscription: UserSubscription | null;
  history: SubscriptionHistoryEntry[];
  plans: SubscriptionPlan[];
  roles: ApiRole[];
};

/**
 * Everything the user page shows, in one load. Only the user itself is required; the
 * rest degrade to empty so a missing plan or a 403 on roles does not blank the page.
 *
 * Loading is derived ("nothing settled for this user yet"), and a reload keeps the
 * previous data on screen until the new answer lands.
 */
export function useUserDetail(id: string) {
  const [tick, setTick] = useState(0);
  const requestKey = `${id}#${tick}`;
  const [loaded, setLoaded] = useState<{ id: string; data: UserBundle } | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([
      adminApi.getUser(id),
      subscriptionsApi.get(id).catch(() => null),
      subscriptionsApi.history(id).catch(() => []),
      plansApi.list().catch(() => []),
      adminApi.listRoles().catch(() => []),
    ])
      .then(([user, subscription, history, plans, roles]) => {
        if (live) setLoaded({ id, data: { user, subscription, history, plans, roles } });
      })
      .catch((err: unknown) => {
        if (live) {
          setFailure({
            key: requestKey,
            message: err instanceof Error ? err.message : 'Could not load the user',
          });
        }
      });
    return () => {
      live = false;
    };
  }, [id, requestKey]);

  const data = loaded?.id === id ? loaded.data : null;
  const error = failure?.key === requestKey ? failure.message : null;

  /** Applies a write's answer locally, without a round trip. */
  const patch = useCallback((next: Partial<UserBundle>) => {
    setLoaded((prev) => (prev ? { ...prev, data: { ...prev.data, ...next } } : prev));
  }, []);

  const reload = useCallback(() => setTick((n) => n + 1), []);

  return { data, error, patch, reload };
}
