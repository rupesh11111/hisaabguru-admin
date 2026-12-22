'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';

import { ShopDetailView } from '../_components/shop-detail-view';

export default function ShopDetailPage() {
  const { id } = useParams<{ id: string }>();
  // The tabs keep `?tab=` in the URL (`useUrlState`), which needs a Suspense boundary.
  return (
    <Suspense>
      <ShopDetailView id={id} />
    </Suspense>
  );
}
