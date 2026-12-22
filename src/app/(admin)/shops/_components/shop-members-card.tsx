'use client';

import { Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Badge, Card, DataTable, EmptyState, Person, type Column } from '@/components/ui';
import { fmtDateTime, fmtRelative } from '@/lib/format';
import type { ShopDetail } from '@/lib/types';

type Member = ShopDetail['memberships'][number];

const columns: Column<Member>[] = [
  {
    key: 'member',
    header: 'Member',
    cell: (m) => (
      <Link
        href={`/users/${m.userId}`}
        onClick={(e) => e.stopPropagation()}
        className="group block max-w-64 hover:text-brand-deep">
        <Person
          name={m.name}
          photoUrl={m.photoUrl}
          sub={<span className="tnum group-hover:underline">{m.phoneNumber}</span>}
        />
      </Link>
    ),
  },
  {
    key: 'role',
    header: 'Role',
    cell: (m) => <Badge label={m.role ?? 'No role'} tone={m.role === 'OWNER' ? 'accent' : 'neutral'} />,
  },
  {
    key: 'permissions',
    header: 'Permissions',
    align: 'right',
    hideBelow: 'sm',
    width: 'w-28',
    cell: (m) => <span className="tnum text-muted">{m.permissions.length}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    width: 'w-28',
    cell: (m) => (
      <Badge dot label={m.acceptedAt ? 'Active' : 'Pending'} tone={m.acceptedAt ? 'ok' : 'accent'} />
    ),
  },
  {
    key: 'since',
    header: 'Since',
    hideBelow: 'md',
    width: 'w-32',
    cell: (m) => {
      const at = m.acceptedAt ?? m.invitedAt;
      return (
        <span className="whitespace-nowrap text-muted" title={fmtDateTime(at)}>
          {fmtRelative(at)}
        </span>
      );
    },
  },
];

export function ShopMembersCard({ members }: { members: Member[] }) {
  const router = useRouter();
  return (
    <Card
      flush
      className="overflow-hidden"
      title={`Members (${members.length})`}
      subtitle="Everyone with access to this shop. Open one to change their role.">
      <DataTable
        columns={columns}
        rows={members}
        getRowId={(m) => m.id}
        onRowClick={(m) => router.push(`/users/${m.userId}`)}
        empty={<EmptyState icon={<Users />} title="No members" />}
      />
    </Card>
  );
}
