import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { SignupsView } from './_components/signups-view';

// The view keeps its period in the URL (useSearchParams), which needs a Suspense boundary.
export default function SignupsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <SignupsView />
    </Suspense>
  );
}
