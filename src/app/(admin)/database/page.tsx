import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { DatabaseView } from './_components/database-view';

// The view reads its section/table/tab from the URL (useSearchParams), which Next
// requires to sit under a Suspense boundary.
export default function DatabasePage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <DatabaseView />
    </Suspense>
  );
}
