import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { ShopTypesView } from './_components/shop-types-view';

// The view keeps its filters in the URL (useSearchParams), which Next
// requires to sit under a Suspense boundary.
export default function ShopTypesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <ShopTypesView />
    </Suspense>
  );
}
