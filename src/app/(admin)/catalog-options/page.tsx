import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { OptionsView } from './_components/options-view';

// The view keeps its tab and archived filter in the URL (useSearchParams), which Next
// requires to sit under a Suspense boundary.
export default function CatalogOptionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <OptionsView />
    </Suspense>
  );
}
