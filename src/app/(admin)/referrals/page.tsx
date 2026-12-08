import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { ReferralsView } from './_components/referrals-view';

// The view reads its tab/filters from the URL (useSearchParams), which Next requires
// to sit under a Suspense boundary.
export default function ReferralsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <ReferralsView />
    </Suspense>
  );
}
