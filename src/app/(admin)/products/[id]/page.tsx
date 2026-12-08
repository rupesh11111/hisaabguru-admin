'use client';

import { useParams } from 'next/navigation';

import { ProductEditor } from './_components/product-editor';

/** Product detail, edit and create (`/products/new` routes here with id === 'new'). */
export default function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  // Keyed so a move to another product (after create or merge) starts from fresh state.
  return <ProductEditor key={id} id={id} />;
}
