'use client';

import { Barcode, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button, Card, Input } from '@/components/ui';
import {
  BarcodeLookupError,
  assertScannableBarcode,
  lookupBarcode,
} from '@/lib/openfoodfacts';

export type PrefillSource = {
  name: string;
  brand?: string;
  category?: string;
  quantity?: string;
};

/**
 * Barcode editor.
 *
 * A desk admin scans with a USB reader in keyboard-wedge mode: it types the digits
 * into whatever is focused and presses Enter. So the input just needs to accept
 * Enter — no camera, no permissions, and it works with typing too.
 */
export function BarcodesCard({
  barcodes,
  onChange,
  onPrefill,
}: {
  barcodes: string[];
  onChange: (next: string[]) => void;
  onPrefill: (product: PrefillSource) => void;
}) {
  const [draft, setDraft] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [looking, setLooking] = useState<string | null>(null);
  const [lookupNote, setLookupNote] = useState<string | null>(null);

  const add = () => {
    const raw = draft.trim();
    if (!raw) return;
    let normalized: string;
    try {
      // Rejects mis-scans up front rather than letting a bad check digit reach the API.
      normalized = assertScannableBarcode(raw);
    } catch (err) {
      setFieldError(err instanceof BarcodeLookupError ? err.message : 'Invalid barcode');
      return;
    }
    if (barcodes.includes(normalized)) {
      setFieldError('This barcode is already in the list');
      return;
    }
    onChange([...barcodes, normalized]);
    setDraft('');
    setFieldError(null);
  };

  const lookup = async (code: string) => {
    setLooking(code);
    setLookupNote(null);
    try {
      const found = await lookupBarcode(code);
      if (!found) {
        setLookupNote(`${code}: no record in Open*Facts. Fill in the details manually`);
        return;
      }
      onPrefill(found);
      setLookupNote(
        found.nameIsGuessed
          ? `Partial details found (${found.source}). Check the name`
          : `Found: ${found.name} (${found.source})`,
      );
    } catch (err) {
      setLookupNote(err instanceof BarcodeLookupError ? err.message : 'Lookup failed');
    } finally {
      setLooking(null);
    }
  };

  return (
    <Card
      title={`Barcodes (${barcodes.length})`}
      subtitle="A USB scanner can scan straight into this field: it types the digits and presses Enter.">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <Input
              aria-label="Add barcode"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setFieldError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add();
                }
              }}
              placeholder="Scan or type 8901719101083"
              inputMode="numeric"
              autoComplete="off"
              className="w-full font-mono"
              error={fieldError ?? undefined}
              hint="EAN-13 / UPC-A / UPC-E. The check digit is verified and the code is normalised to GTIN-13."
            />
          </div>
          <Button variant="secondary" onClick={add} className="h-[38px]">
            <Plus />
            Add
          </Button>
        </div>

        {barcodes.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg border border-dashed border-line px-3 py-4 text-sm text-muted">
            <Barcode className="size-4" />
            No barcodes added yet.
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
            {barcodes.map((code) => (
              <li
                key={code}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span className="tnum flex items-center gap-2 font-mono text-sm text-ink">
                  <Barcode className="size-4 text-muted" />
                  {code}
                </span>
                <span className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void lookup(code)}
                    loading={looking === code}>
                    {looking === code ? null : <Sparkles />}
                    Fill details
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove barcode ${code}`}
                    title="Remove"
                    onClick={() => onChange(barcodes.filter((b) => b !== code))}>
                    <Trash2 />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}

        {lookupNote ? (
          <p className="rounded-lg border border-line bg-ground px-3 py-2 text-sm text-muted">
            {lookupNote}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
