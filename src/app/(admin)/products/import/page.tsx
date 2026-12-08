'use client';

import { ArrowLeft, ClipboardPaste, FileText, RotateCcw, ScanBarcode, Upload } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import {
  Button,
  Card,
  EmptyState,
  ErrorNote,
  Input,
  PageHeader,
  Tabs,
  Textarea,
  useToast,
} from '@/components/ui';
import { adminApi } from '@/lib/api';
import { notifyCatalogChanged } from '@/lib/catalog-events';
import { BarcodeLookupError, assertScannableBarcode, lookupBarcode } from '@/lib/openfoodfacts';
import type { BulkImportResult, UpsertProductInput } from '@/lib/types';

import { SAMPLE, parseCsv, rowProblem, type ParsedRow } from './_components/csv';
import { ImportSteps } from './_components/import-steps';
import { PreviewTable } from './_components/preview-table';
import { ImportResults } from './_components/results-card';

type Mode = 'csv' | 'scan';

export default function ProductImportPage() {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('csv');
  const [csv, setCsv] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The last run, with the source line of each row it sent. */
  const [run, setRun] = useState<{ result: BulkImportResult; lines: number[] } | null>(null);

  const parsed = useMemo(() => parseCsv(csv), [csv]);

  // Scan queue state
  const [scanDraft, setScanDraft] = useState('');
  const [scanRows, setScanRows] = useState<ParsedRow[]>([]);
  const [scanBusy, setScanBusy] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const rows = mode === 'csv' ? parsed : scanRows;
  const validRows = rows.filter((r) => !rowProblem(r));
  // Rows with `error` already explain themselves; these are the ones only this check stops.
  const blankRows = rows.filter((r) => !r.error && rowProblem(r)).length;
  const skipped = rows.length - validRows.length;

  const step: 1 | 2 | 3 = run ? 3 : rows.length > 0 ? 2 : 1;

  const addScan = async () => {
    const raw = scanDraft.trim();
    if (!raw) return;
    let code: string;
    try {
      code = assertScannableBarcode(raw);
    } catch (err) {
      setScanError(err instanceof BarcodeLookupError ? err.message : 'Invalid barcode');
      return;
    }
    if (scanRows.some((r) => r.barcodes?.includes(code))) {
      setScanError('This barcode is already in the queue');
      return;
    }

    setScanError(null);
    setScanDraft('');
    setScanBusy(true);
    try {
      const found = await lookupBarcode(code);
      setScanRows((prev) => [
        ...prev,
        {
          line: prev.length + 1,
          name: found ? (found.brand ? `${found.brand} ${found.name}` : found.name) : '',
          category: found?.category ?? '',
          unit: 'piece',
          packSize: found?.quantity ?? '',
          barcodes: [code],
          error: found ? undefined : 'Not found in OpenFoodFacts. Fill in the details',
        },
      ]);
    } catch (err) {
      // Lookup failed, but the scan itself is still worth queueing.
      setScanRows((prev) => [
        ...prev,
        {
          line: prev.length + 1,
          name: '',
          category: '',
          unit: 'piece',
          packSize: '',
          barcodes: [code],
          error: err instanceof BarcodeLookupError ? err.message : 'Lookup failed',
        },
      ]);
    } finally {
      setScanBusy(false);
    }
  };

  const editScanRow = (index: number, patch: Partial<ParsedRow>) => {
    setScanRows((prev) =>
      prev.map((r, i) => {
        if (i !== index) return r;
        const next = { ...r, ...patch };
        // Once every required field is filled the row is importable again.
        next.error =
          next.name.trim() && next.category.trim() && next.unit.trim() ? undefined : r.error;
        return next;
      }),
    );
  };

  const runImport = async () => {
    // Blank-name rows never get here: one would be a 400 for the whole batch.
    if (validRows.length === 0) return;
    setBusy(true);
    setError(null);
    setRun(null);
    try {
      const payload: UpsertProductInput[] = validRows.map((r) => ({
        name: r.name.trim(),
        category: r.category.trim(),
        unit: r.unit.trim(),
        // Omitted when blank: a sheet without this column must not wipe stored pack sizes.
        packSize: r.packSize?.trim() || undefined,
        barcodes: r.barcodes,
      }));
      const result = await adminApi.bulkImportProducts(payload);
      setRun({ result, lines: validRows.map((r) => r.line) });
      notifyCatalogChanged();
      const { created, updated, failed } = result.summary;
      const summary = `Import finished: ${created} created, ${updated} updated, ${failed} failed.`;
      if (failed > 0) toast.error(summary);
      else toast.success(summary);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Import failed';
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const startOver = () => {
    setRun(null);
    setError(null);
    setCsv('');
    setScanRows([]);
    setScanDraft('');
    setScanError(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/products"
          className="inline-flex w-fit items-center gap-1 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" />
          Products
        </Link>
        <PageHeader
          title="Bulk import"
          description="Add many products to the catalog at once. A product whose barcode already exists is updated, so re-importing is safe."
          actions={
            step > 1 ? (
              <Button variant="secondary" onClick={startOver} disabled={busy}>
                <RotateCcw />
                Start over
              </Button>
            ) : null
          }
        />
      </div>

      <ImportSteps current={step} />

      {error ? <ErrorNote message={error} /> : null}

      {run ? <ImportResults result={run.result} lines={run.lines} /> : null}

      <Card flush className="overflow-hidden">
        <div className="px-5 pt-3">
          <Tabs<Mode>
            value={mode}
            onChange={setMode}
            items={[
              { value: 'csv', label: 'CSV paste', count: parsed.length || undefined },
              { value: 'scan', label: 'Scan queue', count: scanRows.length || undefined },
            ]}
          />
        </div>
        <div className="p-5">
          {mode === 'csv' ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="max-w-2xl text-sm text-muted">
                  Columns: <span className="font-mono text-xs text-ink">name, category, unit, barcodes, pack size</span>.
                  Header optional. Separate multiple barcodes with | or a space. The server
                  maps any category/unit not in the list, and the result shows it.
                </p>
                <Button variant="secondary" size="sm" onClick={() => setCsv(SAMPLE)}>
                  <FileText />
                  Fill sample
                </Button>
              </div>
              <Textarea
                aria-label="CSV rows"
                value={csv}
                onChange={(e) => setCsv(e.target.value)}
                placeholder={SAMPLE}
                rows={10}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted">
                Scan items one after another with the USB scanner. Each code&apos;s name is
                filled in from OpenFoodFacts automatically.
              </p>
              <div className="flex items-start gap-2">
                <div className="flex-1">
                  <Input
                    aria-label="Scan or type a barcode"
                    value={scanDraft}
                    onChange={(e) => {
                      setScanDraft(e.target.value);
                      setScanError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void addScan();
                      }
                    }}
                    placeholder="Scan or type 8901719101083"
                    inputMode="numeric"
                    autoComplete="off"
                    autoFocus
                    className="w-full font-mono"
                    error={scanError ?? undefined}
                    hint="The scanner sends Enter, so each scan adds a row automatically."
                  />
                </div>
                <Button
                  variant="secondary"
                  className="h-[38px]"
                  onClick={() => void addScan()}
                  loading={scanBusy}>
                  {scanBusy ? null : <ScanBarcode />}
                  Add
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Card
        flush
        className="overflow-hidden"
        title={
          rows.length > 0
            ? `${rows.length} rows, ${validRows.length} ready to import`
            : 'Preview'
        }
        subtitle={
          rows.length === 0
            ? 'Each row is checked here before anything is sent.'
            : `${
                blankRows > 0
                  ? `${blankRows} rows have an empty name, category or unit and will not be sent. `
                  : ''
              }${
                skipped === 0
                  ? 'Every row is valid.'
                  : mode === 'scan'
                    ? 'Fill in the empty fields; incomplete rows will be skipped.'
                    : 'Red rows will be skipped. Fix the CSV and paste it again.'
              }`
        }
        actions={
          <Button
            onClick={() => void runImport()}
            loading={busy}
            disabled={validRows.length === 0}>
            {busy ? null : <Upload />}
            Import {validRows.length} products
          </Button>
        }>
        {rows.length === 0 ? (
          <EmptyState
            icon={mode === 'csv' ? <ClipboardPaste /> : <ScanBarcode />}
            title="Nothing to import yet"
            description={
              mode === 'csv'
                ? 'Paste rows above, or press Fill sample to see the format.'
                : 'Scan a barcode above to start the queue.'
            }
          />
        ) : (
          <PreviewTable rows={rows} editable={mode === 'scan'} onEdit={editScanRow} />
        )}
      </Card>
    </div>
  );
}
