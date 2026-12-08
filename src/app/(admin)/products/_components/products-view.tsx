'use client';

import { PackageSearch, Plus, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorNote,
  PageHeader,
  Pagination,
  Tabs,
  useToast,
} from '@/components/ui';
import { adminApi, catalogOptionsApi } from '@/lib/api';
import { notifyCatalogChanged } from '@/lib/catalog-events';
import type { CatalogOption } from '@/lib/types';

import { PAGE_SIZES, useProductsQuery } from '../_lib/use-products-query';
import { BulkActionBar } from './bulk-action-bar';
import { productColumns, type ProductRow } from './product-columns';
import { ProductsToolbar } from './products-toolbar';
import type { RowAction } from './row-actions';

/** Same cap as the API's bulk DTO. A bulk action must stay a reviewed batch. */
const MAX_BULK = 25;

const SCOPE_HINT: Record<string, string> = {
  local:
    'Only in the shop that created it. Approve a row to make it Global, so every shop scanning it gets it prefilled.',
  global: 'Prefilled for every shop that scans these barcodes.',
  rejected: 'Never prefilled anywhere. Each row keeps its barcode, so no duplicate is created.',
  all: 'Every product in the catalog.',
};

const nf = new Intl.NumberFormat('en-IN');

type Pending = { kind: 'approve' | 'reject'; rows: ProductRow[] };

const EMPTY: ReadonlySet<string> = new Set();

export function ProductsView() {
  const router = useRouter();
  const toast = useToast();
  const { view, setView, search, setSearch, data, loading, error, reload } = useProductsQuery();

  const [categories, setCategories] = useState<CatalogOption[]>([]);
  // A selection made under one view must not ride along into another, so it is stored
  // with the view it was made in and reads as empty anywhere else.
  const viewKey = JSON.stringify(view);
  const [selection, setSelection] = useState<{ view: string; ids: Set<string> }>({
    view: viewKey,
    ids: new Set(),
  });
  const selected = selection.view === viewKey ? selection.ids : EMPTY;
  const setSelected = useCallback(
    (ids: Set<string>) => setSelection({ view: viewKey, ids }),
    [viewKey],
  );
  const [pending, setPending] = useState<Pending | null>(null);
  const [acting, setActing] = useState(false);

  // The category filter is a convenience; the list works without it.
  useEffect(() => {
    catalogOptionsApi
      .list('CATEGORY')
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const afterChange = useCallback(
    (message: string) => {
      toast.success(message);
      notifyCatalogChanged();
      setSelected(new Set());
      reload();
    },
    [toast, reload, setSelected],
  );

  const onAction = useCallback(
    async (action: RowAction, row: ProductRow) => {
      if (action === 'open') return router.push(`/products/${row.id}`);
      if (action === 'approve' || action === 'reject') {
        return setPending({ kind: action, rows: [row] });
      }
      try {
        if (action === 'archive') await adminApi.archiveProduct(row.id);
        else await adminApi.restoreProduct(row.id);
        afterChange(`"${row.name}" ${action === 'archive' ? 'archived' : 'restored'}.`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Action failed');
      }
    },
    [router, afterChange, toast],
  );

  const runPending = async () => {
    if (!pending) return;
    const { kind, rows } = pending;
    const verb = kind === 'approve' ? 'approved' : 'rejected';
    setActing(true);
    try {
      let done = rows.length;
      if (rows.length === 1 && rows[0]) {
        if (kind === 'approve') await adminApi.verifyProduct(rows[0].id);
        else await adminApi.rejectProduct(rows[0].id);
      } else {
        const ids = rows.map((r) => r.id);
        done =
          kind === 'approve'
            ? (await adminApi.verifyProducts(ids)).verified
            : (await adminApi.rejectProducts(ids)).rejected;
      }
      setPending(null);
      afterChange(
        done === rows.length
          ? `${done} product${done === 1 ? '' : 's'} ${verb}.`
          : `${done} of ${rows.length} ${verb}; the rest were no longer pending.`,
      );
    } catch (err) {
      setPending(null);
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActing(false);
    }
  };

  const columns = useMemo(() => productColumns(onAction), [onAction]);
  const rows = data?.items ?? [];
  const counts = data?.scopeCounts;
  const waiting = counts ? counts.local - counts.rejected : null;
  const filtered = Boolean(view.q || view.source || view.category || view.barcode || view.photo);

  return (
    <div className="flex flex-col gap-6 pb-20">
      <PageHeader
        title="Products"
        description={
          counts ? (
            <>
              <span className="tnum">{nf.format(counts.all)}</span> products in the catalog
              {waiting ? (
                <>
                  {' · '}
                  <span className="tnum font-semibold text-accent-deep">{nf.format(waiting)}</span>{' '}
                  waiting for review
                </>
              ) : null}
            </>
          ) : (
            'Global catalog and every shop’s own items'
          )
        }
        actions={
          <>
            <Link href="/products/import">
              <Button variant="secondary">
                <Upload />
                Bulk import
              </Button>
            </Link>
            <Link href="/products/new">
              <Button>
                <Plus />
                New product
              </Button>
            </Link>
          </>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <Card flush className="overflow-hidden">
        <div className="px-5 pt-3">
          <Tabs
            value={view.scope}
            onChange={(scope) => setView({ scope })}
            items={[
              { value: 'local', label: 'Local', count: counts?.local ?? null, highlight: true },
              { value: 'global', label: 'Global', count: counts?.global ?? null },
              { value: 'rejected', label: 'Rejected', count: counts?.rejected ?? null },
              { value: 'all', label: 'All', count: counts?.all ?? null },
            ]}
          />
          <p className="pt-2.5 text-xs text-muted">{SCOPE_HINT[view.scope]}</p>
        </div>

        <ProductsToolbar
          view={view}
          setView={setView}
          search={search}
          setSearch={setSearch}
          categories={categories}
        />

        <div className="border-t border-line">
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(r) => r.id}
            loading={loading && !data}
            refreshing={loading && !!data}
            sortKey={view.sort}
            onSort={(sort) => setView({ sort })}
            onRowClick={(r) => router.push(`/products/${r.id}`)}
            selection={{
              selected,
              onChange: setSelected,
              // The bulk API touches active pending rows only.
              isSelectable: (r) => r.verification === 'provisional' && !r.archivedAt,
              max: MAX_BULK,
            }}
            empty={
              <EmptyState
                icon={<PackageSearch />}
                title={filtered ? 'No products match' : 'Nothing here yet'}
                description={
                  filtered
                    ? 'Try another search, or clear the filters.'
                    : 'Products appear here as shops scan barcodes, or when you create or import them.'
                }
              />
            }
          />
        </div>

        {data && data.total > 0 ? (
          <div className="border-t border-line">
            <Pagination
              page={Number(view.page)}
              pageSize={Number(view.size)}
              total={data.total}
              pageSizes={[...PAGE_SIZES]}
              onPageChange={(p) => {
                setView({ page: String(p) });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPageSizeChange={(s) => setView({ size: String(s) })}
            />
          </div>
        ) : null}
      </Card>

      <BulkActionBar
        count={selected.size}
        max={MAX_BULK}
        onApprove={() =>
          setPending({ kind: 'approve', rows: rows.filter((r) => selected.has(r.id)) })
        }
        onReject={() =>
          setPending({ kind: 'reject', rows: rows.filter((r) => selected.has(r.id)) })
        }
        onClear={() => setSelected(new Set())}
      />

      <ConfirmDialog
        open={pending !== null}
        title={`${pending?.kind === 'reject' ? 'Reject' : 'Approve'} ${pending?.rows.length ?? 0} product${
          pending?.rows.length === 1 ? '' : 's'
        }?`}
        message={
          pending?.kind === 'reject'
            ? 'Rejected rows are never prefilled into other shops. They keep their barcode, so no duplicate is created when it is scanned again.'
            : 'Approved rows become Global: prefilled into every shop that scans these barcodes. Approve only names, categories and units you have checked.'
        }
        confirmLabel={pending?.kind === 'reject' ? 'Reject' : 'Approve'}
        tone={pending?.kind === 'reject' ? 'danger' : 'primary'}
        loading={acting}
        onConfirm={() => void runPending()}
        onCancel={() => setPending(null)}>
        <ul className="max-h-48 list-disc overflow-y-auto pl-5 text-sm text-ink">
          {pending?.rows.map((p) => (
            <li key={p.id}>
              {p.name} <span className="text-muted">· {p.category}</span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>
    </div>
  );
}
