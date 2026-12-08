import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { UsersView } from './_components/users-view';

// The view reads its tab/filters from the URL (useSearchParams), which Next requires
// to sit under a Suspense boundary.
export default function UsersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <UsersView />
    </Suspense>
  );
}
