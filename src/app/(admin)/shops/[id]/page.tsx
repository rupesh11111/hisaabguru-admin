'use client';

import { useParams } from 'next/navigation';

import { ShopDetailView } from '../_components/shop-detail-view';

export default function ShopDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <ShopDetailView id={id} />;
}
