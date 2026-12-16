'use client';

import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Plus, Shapes } from 'lucide-react';
import { useState } from 'react';

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  DropdownMenu,
  EmptyState,
  ErrorNote,
  PageHeader,
  useToast,
  type Column,
  type MenuItem,
} from '@/components/ui';
import { shopTypesApi } from '@/lib/api';
import type { ShopType } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';

import { featureLabel } from './features';
import { ShopTypeDialog } from './shop-type-dialog';

const nf = new Intl.NumberFormat('en-IN');

/** Each grouping, then the shops under it: the order a reader needs to see what inherits what. */
function grouped(items: ShopType[]): ShopType[] {
  return items
    .filter((t) => t.parentKey === null)
    .flatMap((g) => [g, ...items.filter((t) => t.parentKey === g.key)]);
}

export function ShopTypesView() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(
    'shop-types',
    shopTypesApi.list,
    'Could not load shop types',
  );
  const [editing, setEditing] = useState<{ type: ShopType | null } | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ShopType | null>(null);
  const [archiving, setArchiving] = useState(false);

  const items = data?.items ?? [];
  const groups = items.filter((t) => t.parentKey === null);

  const restore = async (t: ShopType) => {
    try {
      await shopTypesApi.restore(t.key);
      toast.success(`"${t.labelEnglish}" is offered again.`);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Restore failed');
    }
  };

  const archive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await shopTypesApi.archive(archiveTarget.key);
      toast.success(`"${archiveTarget.labelEnglish}" archived.`);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Archive failed');
    } finally {
      setArchiving(false);
      setArchiveTarget(null);
    }
  };

  const actions = (t: ShopType): MenuItem[] => {
    const list: MenuItem[] = [
      { label: 'Edit', icon: <Pencil />, onSelect: () => setEditing({ type: t }) },
    ];
    if (t.archivedAt) {
      list.push({
        label: 'Restore',
        icon: <ArchiveRestore />,
        separated: true,
        onSelect: () => void restore(t),
      });
    } else if (t.parentKey !== null) {
      list.push({
        label: 'Archive',
        icon: <Archive />,
        tone: 'danger',
        separated: true,
        onSelect: () => setArchiveTarget(t),
      });
    }
    return list;
  };

  const inherited = (t: ShopType) =>
    items.find((g) => g.key === t.parentKey)?.features.filter((f) => !t.features.includes(f)) ?? [];

  const columns: Column<ShopType>[] = [
    {
      key: 'name',
      header: 'Shop type',
      cell: (t) =>
        t.parentKey === null ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">{t.labelEnglish}</span>
            <Badge label="Group · internal" tone="accent" />
          </span>
        ) : (
          <span className="flex flex-wrap items-center gap-2 pl-6">
            <span className="text-ink">{t.labelEnglish}</span>
            {t.archivedAt ? <Badge label="Archived" tone="danger" /> : null}
          </span>
        ),
    },
    {
      key: 'labels',
      header: 'Hinglish · Hindi',
      hideBelow: 'md',
      cell: (t) => (
        <span className="text-muted">
          {t.labelHinglish} · {t.labelHindi}
        </span>
      ),
    },
    {
      key: 'features',
      header: 'Features',
      cell: (t) => (
        <span className="flex flex-wrap gap-1.5">
          {t.features.map((f) => (
            <Badge key={f} label={featureLabel(f)} tone="accent" />
          ))}
          {inherited(t).map((f) => (
            <span key={f} className="text-xs text-muted">
              {featureLabel(f)} (from group)
            </span>
          ))}
          {t.features.length + inherited(t).length === 0 ? <span className="text-muted">—</span> : null}
        </span>
      ),
    },
    {
      key: 'shops',
      header: 'Shops',
      align: 'right',
      width: 'w-20',
      cell: (t) => (
        <span className="tnum text-muted">{t.parentKey === null ? '' : nf.format(t.shops)}</span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      align: 'right',
      width: 'w-12',
      cell: (t) => (
        <DropdownMenu
          label={`Actions for ${t.labelEnglish}`}
          items={actions(t)}
          trigger={
            <span className="flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-ground hover:text-ink">
              <MoreHorizontal className="size-4" />
            </span>
          }
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Shop types"
        description="What a shopkeeper picks as their shop, and what it switches on in the app. Groups are ours: a shopkeeper never sees them, and every type in a group gets its features."
        actions={
          <Button onClick={() => setEditing({ type: null })} disabled={!data}>
            <Plus />
            New shop type
          </Button>
        }
      />
      {error ? <ErrorNote message={error} /> : null}
      <Card flush className="overflow-hidden">
        <DataTable
          columns={columns}
          rows={grouped(items)}
          getRowId={(t) => t.key}
          loading={loading && !data}
          refreshing={loading && !!data}
          skeletonRows={8}
          onRowClick={(t) => setEditing({ type: t })}
          empty={<EmptyState icon={<Shapes />} title="No shop types" description="Run the API migrations." />}
        />
      </Card>

      {editing && data ? (
        <ShopTypeDialog
          key={editing.type?.key ?? 'new'}
          type={editing.type}
          groups={groups}
          features={data.features}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            toast.success(message);
            reload();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={archiveTarget !== null}
        title="Archive this shop type?"
        message={`"${archiveTarget?.labelEnglish ?? ''}" will no longer be offered to new shops. ${nf.format(archiveTarget?.shops ?? 0)} shops of this type keep it, with its features.`}
        confirmLabel="Archive"
        loading={archiving}
        onConfirm={() => void archive()}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
