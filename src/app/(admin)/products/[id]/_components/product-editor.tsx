'use client';

import { Camera, GitMerge } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { MergeProductDialog } from '@/components/merge-product-dialog';
import { OffDataPanel } from '@/components/off-data-panel';
import { ProductPhotos } from '@/components/product-photos';
import { Card, ConfirmDialog, EmptyState, ErrorNote, Skeleton, useToast } from '@/components/ui';
import { ApiError, adminApi, catalogOptionsApi } from '@/lib/api';
import { notifyCatalogChanged } from '@/lib/catalog-events';
import type { CatalogOption, ProductCorrection, ProductDetail } from '@/lib/types';

import { BarcodesCard } from './barcodes-card';
import { DetailsCard } from './details-card';
import {
  EMPTY_FORM,
  PACK_SIZE_MAX,
  SHELF_LIFE_MAX,
  diffForm,
  formOf,
  matchCategory,
  pairValid,
  shelfLifeValid,
  type Form,
} from './form';
import { ProductHeader, type HeaderAction } from './product-header';
import { SaveBar } from './save-bar';
import { SaveConfirm } from './save-confirm';
import { CorrectionsCard, FactsCard, StockedByCard } from './side-cards';

/**
 * One screen serves both modes; `/products/new` routes here with id === 'new'.
 * The page keys this by id, so moving to another product (after create or merge)
 * starts from fresh state instead of carrying the old form along.
 */
export function ProductEditor({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const isNew = id === 'new';

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  /** Last saved state — the baseline the dirty check compares against. */
  const [baseline, setBaseline] = useState<Form>(EMPTY_FORM);
  const [corrections, setCorrections] = useState<ProductCorrection[]>([]);
  /** Null until loaded, and stays null if loading failed. */
  const [catalog, setCatalog] = useState<{
    categories: CatalogOption[];
    units: CatalogOption[];
    packs: CatalogOption[];
  } | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [reason, setReason] = useState('');
  const [overrideCustomized, setOverrideCustomized] = useState(false);
  const [busy, setBusy] = useState<HeaderAction | null>(null);
  const [confirmVerify, setConfirmVerify] = useState<'approve' | 'reject' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);

  // Derived, not set in an effect: a saved product is loading until it or its error lands.
  const loading = !isNew && product === null && loadError === null;

  const patch = useCallback(
    (next: Partial<Form>) => setForm((prev) => ({ ...prev, ...next })),
    [],
  );

  const loadCorrections = useCallback((productId: string) => {
    // The history is secondary; its failure must not take the page down.
    adminApi
      .listProductCorrections(productId)
      .then(setCorrections)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    adminApi
      .getProduct(id)
      .then((p) => {
        if (cancelled) return;
        setProduct(p);
        setForm(formOf(p));
        setBaseline(formOf(p));
        loadCorrections(p.id);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Could not load product');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew, loadCorrections]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      catalogOptionsApi.list('CATEGORY'),
      catalogOptionsApi.list('UNIT'),
      catalogOptionsApi.list('PACK'),
    ])
      .then(([categories, units, packs]) => {
        if (!cancelled) setCatalog({ categories, units, packs });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setOptionsError(err instanceof Error ? err.message : 'Could not load options');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(baseline),
    [form, baseline],
  );
  const changes = useMemo(() => (isNew ? [] : diffForm(form, baseline)), [form, baseline, isNew]);

  // Defensive: this page crashed once because an endpoint's declared type promised
  // `stockedBy` that the response never carried. Types across a network boundary are
  // a claim, not a guarantee — read it through a fallback.
  const stockedBy = product?.stockedBy ?? [];

  /** Validates first, so the dialog never opens on a form that cannot be saved. */
  const requestSave = () => {
    if (!form.name.trim() || !form.category.trim() || !form.unit.trim()) {
      setError('Name, category and unit are all required');
      toast.error('Name, category and unit are all required');
      return;
    }
    if (!shelfLifeValid(form.shelfLifeDays)) {
      setError(`Shelf life must be between 1 and ${SHELF_LIFE_MAX} days`);
      toast.error(`Shelf life must be between 1 and ${SHELF_LIFE_MAX} days`);
      return;
    }
    const sizeProblem = !pairValid(form.contentQty, form.contentUnit)
      ? 'One piece holds: give both the number and its unit'
      : !pairValid(form.defaultPackQty, form.defaultPackName)
        ? 'Default pack: give both the pack and how much it holds'
        : null;
    if (sizeProblem) {
      setError(sizeProblem);
      toast.error(sizeProblem);
      return;
    }
    setError(null);
    setConfirmSave(true);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const input = {
        name: form.name.trim(),
        category: form.category.trim(),
        unit: form.unit.trim(),
        // The pair wins when filled (the API writes the text from it); otherwise the old
        // text goes, and the API parses "100 g" into the pair itself. Null, not undefined:
        // omitting it would leave a cleared field on the server.
        ...(form.contentQty.trim()
          ? { contentQty: Number(form.contentQty), contentUnit: form.contentUnit }
          : { packSize: form.packSize.trim() || null }),
        defaultPackName: form.defaultPackName || null,
        defaultPackQty: form.defaultPackName ? Number(form.defaultPackQty) : null,
        defaultShelfLifeDays: form.shelfLifeDays.trim() ? Number(form.shelfLifeDays) : null,
        barcodes: form.barcodes,
        openFoodFactsData: form.offData,
      };
      if (isNew) {
        const created = await adminApi.createProduct(input);
        notifyCatalogChanged();
        toast.success(`"${created.name}" added to the catalog.`);
        router.replace(`/products/${created.id}`);
        return;
      }
      const updated = await adminApi.updateProduct(id, {
        ...input,
        reason: reason.trim() || undefined,
        overrideCustomized,
      });
      setProduct(updated);
      setBaseline(formOf(updated));
      setForm(formOf(updated));
      setReason('');
      setOverrideCustomized(false);
      // Report the real reach of the edit — how many shops it rewrote, and how many
      // it left alone because they had made that field their own.
      const c = updated.correction;
      toast.success(
        c
          ? `Saved — ${c.propagatedCount} shop row(s) updated${
              c.skippedCount > 0 ? `, ${c.skippedCount} skipped (customised by the shop)` : ''
            }.`
          : 'Saved — no change to display data.',
      );
      loadCorrections(id);
    } catch (err) {
      // A 409 here means another catalog row already claims one of these barcodes.
      const message = err instanceof ApiError ? err.message : 'Save failed';
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
      setConfirmSave(false);
    }
  };

  const setVerification = async (action: 'approve' | 'reject') => {
    setBusy(action);
    try {
      const updated =
        action === 'approve' ? await adminApi.verifyProduct(id) : await adminApi.rejectProduct(id);
      setProduct((prev) => (prev ? { ...prev, ...updated } : updated));
      notifyCatalogChanged();
      toast.success(
        action === 'approve'
          ? 'Approved — other shops will now get it as a prefill.'
          : 'Rejected — no shop will get it as a prefill.',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(null);
      setConfirmVerify(null);
    }
  };

  const setArchived = async (archive: boolean) => {
    setBusy(archive ? 'archive' : 'restore');
    try {
      if (archive) await adminApi.archiveProduct(id);
      else await adminApi.restoreProduct(id);
      const fresh = await adminApi.getProduct(id);
      setProduct(fresh);
      notifyCatalogChanged();
      toast.success(
        archive
          ? 'Archived — hidden from the catalog and never prefilled. Its barcodes stay claimed.'
          : 'Restored to the active catalog.',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy('delete');
    try {
      await adminApi.deleteProduct(id);
      notifyCatalogChanged();
      toast.success(`"${product?.name ?? 'Product'}" deleted permanently.`);
      router.replace('/products');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
      setBusy(null);
      setConfirmDelete(false);
    }
  };

  const onHeaderAction = (action: HeaderAction) => {
    if (action === 'approve' || action === 'reject') setConfirmVerify(action);
    else if (action === 'archive') void setArchived(true);
    else if (action === 'restore') void setArchived(false);
    else if (action === 'merge') setMergeOpen(true);
    else setConfirmDelete(true);
  };

  if (loading) return <EditorSkeleton />;

  if (loadError) {
    return (
      <div className="flex flex-col gap-6">
        <ProductHeader
          product={null}
          isNew={false}
          name=""
          dirty={false}
          busy={null}
          saving={false}
          onAction={() => undefined}
          onCreate={() => undefined}
        />
        <ErrorNote message={loadError} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-24">
      <ProductHeader
        product={product}
        isNew={isNew}
        name={form.name}
        dirty={dirty}
        busy={busy}
        saving={saving}
        onAction={onHeaderAction}
        onCreate={requestSave}
      />

      {error ? <ErrorNote message={error} /> : null}
      {product?.mergedIntoId ? (
        <p className="flex items-start gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink shadow-sm">
          <GitMerge className="mt-0.5 size-4 shrink-0 text-muted" />
          <span>
            This product was merged into{' '}
            {product.mergedInto ? (
              <Link
                href={`/products/${product.mergedInto.id}`}
                className="font-semibold text-brand-deep hover:underline">
                {product.mergedInto.name}
              </Link>
            ) : (
              'another product'
            )}
            . Its barcodes and shops moved there; edit that product instead.
          </span>
        </p>
      ) : null}
      {optionsError ? (
        <ErrorNote
          message={`Could not load categories/units (${optionsError}). The current value can still be saved; reload the page to pick a new one.`}
        />
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
          <DetailsCard form={form} baseline={baseline} catalog={catalog} onChange={patch} />

          <BarcodesCard
            barcodes={form.barcodes}
            onChange={(barcodes) => patch({ barcodes })}
            onPrefill={(p) => {
              // Never clobber what the admin already typed — fill only the blanks. Unit is
              // left alone: OFF's `quantity` is a pack size ("100 g"), not a unit. Functional
              // update because the lookup is async and the admin may type meanwhile.
              setForm((prev) => ({
                ...prev,
                name: prev.name.trim() || (p.brand ? `${p.brand} ${p.name}` : p.name),
                category:
                  prev.category.trim() || matchCategory(p.category, catalog?.categories ?? []),
                packSize:
                  prev.packSize.trim() || (p.quantity ?? '').slice(0, PACK_SIZE_MAX).trim(),
              }));
            }}
          />

          {product ? (
            // Merged, and the form left alone: a photo is applied at once and must not
            // disturb unsaved edits or the baseline the dirty check compares against.
            <ProductPhotos
              product={product}
              onChange={(updated) =>
                setProduct((prev) => (prev ? { ...prev, ...updated } : updated))
              }
            />
          ) : (
            <Card title="Photos">
              <EmptyState
                icon={<Camera />}
                title="Save first"
                description="Save the product first, then you can add photos."
              />
            </Card>
          )}

          <OffDataPanel
            data={form.offData}
            barcodes={form.barcodes}
            onChange={(offData) => patch({ offData })}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {product ? (
            <>
              <FactsCard product={product} stockedCount={stockedBy.length} />
              <StockedByCard
                productId={product.id}
                stockedBy={stockedBy}
                units={catalog?.units ?? []}
                productPhotoCount={product.imageUrls.length}
                onPhotoCopied={(updated) =>
                  setProduct((prev) => (prev ? { ...prev, ...updated } : updated))
                }
              />
              <CorrectionsCard corrections={corrections} />
            </>
          ) : (
            <Card title="Before you create">
              <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-muted">
                <li>Scan a barcode, then use Fill details to prefill from Open*Facts.</li>
                <li>Category and unit are picked from Categories, Units, Packs &amp; Sizes.</li>
                <li>Photos can be added once the product is saved.</li>
              </ul>
            </Card>
          )}
        </div>
      </div>

      <SaveBar
        visible={!isNew && dirty}
        count={changes.length}
        saving={saving}
        onDiscard={() => {
          setForm(baseline);
          setError(null);
        }}
        onSave={requestSave}
      />

      <SaveConfirm
        open={confirmSave}
        isNew={isNew}
        form={form}
        changes={changes}
        stockedBy={stockedBy}
        reason={reason}
        onReason={setReason}
        overrideCustomized={overrideCustomized}
        onOverrideCustomized={setOverrideCustomized}
        saving={saving}
        onConfirm={() => void save()}
        onCancel={() => setConfirmSave(false)}
      />

      <ConfirmDialog
        open={confirmVerify !== null}
        title={confirmVerify === 'reject' ? 'Reject this product?' : 'Approve this product?'}
        message={
          confirmVerify === 'reject'
            ? 'Rejected rows are never prefilled into other shops. It keeps its barcode, so no duplicate is created when it is scanned again.'
            : 'It becomes Global: prefilled into every shop that scans these barcodes. Approve only a name, category and unit you have checked.'
        }
        confirmLabel={confirmVerify === 'reject' ? 'Reject' : 'Approve'}
        tone={confirmVerify === 'reject' ? 'danger' : 'primary'}
        loading={busy === 'approve' || busy === 'reject'}
        onConfirm={() => {
          if (confirmVerify) void setVerification(confirmVerify);
        }}
        onCancel={() => setConfirmVerify(null)}>
        {product ? (
          <p className="rounded-lg border border-line bg-ground p-3 text-sm text-ink">
            {product.name} <span className="text-muted">· {product.category} · {product.unit}</span>
          </p>
        ) : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete permanently?"
        message={`"${product?.name ?? ''}" will be removed for good, with its correction history. Its barcodes become free, so the next scan of one creates a new product. Shops keep their own item data.`}
        loading={busy === 'delete'}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />

      {mergeOpen && product ? (
        <MergeProductDialog
          source={{ id: product.id, name: product.name }}
          onClose={() => setMergeOpen(false)}
          onMerged={(res) => {
            notifyCatalogChanged();
            toast.success(`Merged into the kept product — ${res.movedShops} shop(s) re-linked.`);
            router.replace(`/products/${res.targetId}`);
          }}
        />
      ) : null}
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-4 w-24" />
      <div className="flex items-start gap-4">
        <Skeleton className="size-16 rounded-xl" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-5 shadow-sm">
              <Skeleton className="h-5 w-32" />
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-9 sm:col-span-2" />
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-line bg-surface p-5 shadow-sm">
          <Skeleton className="h-5 w-20" />
          <div className="mt-5 flex flex-col gap-3">
            {Array.from({ length: 7 }, (_, i) => (
              <Skeleton key={i} className="h-4" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
