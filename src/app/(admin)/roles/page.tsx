import { Suspense } from 'react';

import { Spinner } from '@/components/ui';

import { RolesView } from './_components/roles-view';

// The view reads its search/filters/editor from the URL (useSearchParams), which Next
// requires to sit under a Suspense boundary.
export default function RolesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Spinner size={26} />
        </div>
      }>
      <RolesView />
    </Suspense>
  );
}
