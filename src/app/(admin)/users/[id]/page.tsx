'use client';

import { useParams } from 'next/navigation';

import { UserDetailView } from '../_components/user-detail-view';

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <UserDetailView id={id} />;
}
