import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { ProductsView } from './_components/products-view';

// The view reads its tab/filters from the URL (useSearchParams), which Next requires
// to sit under a Suspense boundary.
export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <ProductsView />
    </Suspense>
  );
}
