'use client';

import { Plus, Tags } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorNote,
  FilterSelect,
  PageHeader,
  SearchInput,
  Tabs,
  useToast,
} from '@/components/ui';
import { catalogOptionsApi, shopTypesApi } from '@/lib/api';
import type { CatalogOption, CatalogOptionKind } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';
import { useUrlState } from '@/lib/use-url-state';

import { optionColumns, type OptionAction } from './option-columns';
import { OptionDialog } from './option-dialog';
import { KIND_NOUN, KIND_PLURAL } from './option-kinds';

const DEFAULT_VIEW = { tab: 'CATEGORY' as string, show: 'active' };
const TABS = ['CATEGORY', 'UNIT', 'PACK'] as const;
const SHOW = ['active', 'all'] as const;

type Lists = Record<CatalogOptionKind, CatalogOption[]>;

/** Dialog state: closed, creating (`option` null) or editing one option. */
type Editing = { option: CatalogOption | null } | null;

export function OptionsView() {
  const toast = useToast();
  const [view, setView] = useUrlState(DEFAULT_VIEW, { tab: TABS, show: SHOW });
  const kind = view.tab as CatalogOptionKind;
  const showArchived = view.show === 'all';
  const [search, setSearch] = useState('');

  // Both lists load together so both tabs can show a count.
  const {
    data: lists,
    loading,
    error,
    reload,
  } = useFetch<Lists>(
    `options:${showArchived}`,
    async () => {
      const [CATEGORY, UNIT, PACK] = await Promise.all([
        catalogOptionsApi.list('CATEGORY', showArchived),
        catalogOptionsApi.list('UNIT', showArchived),
        catalogOptionsApi.list('PACK', showArchived),
      ]);
      return { CATEGORY, UNIT, PACK };
    },
    'Could not load options',
  );

  const { data: types } = useFetch('shop-types', shopTypesApi.list, 'Could not load shop types');

  const [editing, setEditing] = useState<Editing>(null);
  const [archiveTarget, setArchiveTarget] = useState<CatalogOption | null>(null);
  const [archiving, setArchiving] = useState(false);

  const restore = useCallback(
    async (o: CatalogOption) => {
      try {
        await catalogOptionsApi.restore(o.id);
        toast.success(`"${o.value}" restored to the picker.`);
        reload();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Restore failed');
      }
    },
    [toast, reload],
  );

  const onAction = useCallback(
    (action: OptionAction, o: CatalogOption) => {
      if (action === 'edit') setEditing({ option: o });
      else if (action === 'archive') setArchiveTarget(o);
      else void restore(o);
    },
    [restore],
  );

  const archive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      await catalogOptionsApi.archive(archiveTarget.id);
      toast.success(`"${archiveTarget.value}" archived.`);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Archive failed');
    } finally {
      setArchiving(false);
      setArchiveTarget(null);
    }
  };

  const columns = useMemo(
    () =>
      optionColumns(
        onAction,
        (key) => types?.items.find((t) => t.key === key)?.labelEnglish ?? key,
      ),
    [onAction, types],
  );
  const term = search.trim().toLowerCase();
  const rows = (lists?.[kind] ?? []).filter(
    (o) =>
      !term ||
      [o.value, o.labelHinglish, o.labelHindi, o.labelEnglish].some((v) =>
        v.toLowerCase().includes(term),
      ),
  );
  const noun = KIND_NOUN[kind];
  const plural = KIND_PLURAL[kind];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Categories, Units & Packs"
        description="Product forms and the app's loose-goods screens pick from these lists. Archiving an option only removes it from the picker; items keep their value."
        actions={
          <Button onClick={() => setEditing({ option: null })}>
            <Plus />
            New {noun}
          </Button>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <Card flush className="overflow-hidden">
        <div className="px-5 pt-3">
          <Tabs<string>
            value={view.tab}
            onChange={(tab) => {
              setSearch('');
              setView({ tab });
            }}
            items={[
              { value: 'CATEGORY', label: 'Categories', count: lists ? lists.CATEGORY.length : null },
              { value: 'UNIT', label: 'Units', count: lists ? lists.UNIT.length : null },
              { value: 'PACK', label: 'Packs', count: lists ? lists.PACK.length : null },
            ]}
          />
        </div>

        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={`Search ${plural}`}
            className="sm:max-w-sm sm:flex-1"
          />
          <FilterSelect
            label="Show"
            value={view.show}
            onChange={(show) => setView({ show })}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'all', label: 'Active + archived' },
            ]}
          />
          <p className="text-xs text-muted sm:ml-auto">
            System options are built in and cannot be archived.
          </p>
        </div>

        <div className="border-t border-line">
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(o) => o.id}
            loading={loading && !lists}
            refreshing={loading && !!lists}
            skeletonRows={6}
            onRowClick={(o) => setEditing({ option: o })}
            empty={
              <EmptyState
                icon={<Tags />}
                title={term ? `No ${plural} match` : `No ${plural}`}
                description={
                  term
                    ? 'Try another search.'
                    : 'Add a new option, or show archived ones too.'
                }
              />
            }
          />
        </div>
      </Card>

      {editing ? (
        <OptionDialog
          // Keyed so switching from one option to another starts a fresh draft.
          key={editing.option?.id ?? `new-${kind}`}
          kind={editing.option?.kind ?? kind}
          option={editing.option}
          shopTypes={types?.items ?? []}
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
        title={`Archive this ${archiveTarget ? KIND_NOUN[archiveTarget.kind] : ''}?`}
        message={`"${archiveTarget?.value ?? ''}" will only be removed from the picker. Existing items keep their value — ${archiveTarget?.usage.inventory ?? 0} inventory rows and ${archiveTarget?.usage.products ?? 0} products are not affected.`}
        confirmLabel="Archive"
        loading={archiving}
        onConfirm={() => void archive()}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
