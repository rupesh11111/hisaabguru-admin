import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { PlansView } from './_components/plans-view';

// The view reads its tab/search/editor from the URL (useSearchParams), which Next
// requires to sit under a Suspense boundary.
export default function PlansPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <PlansView />
    </Suspense>
  );
}
