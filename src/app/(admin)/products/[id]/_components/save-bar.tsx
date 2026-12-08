'use client';

import { RotateCcw, Save } from 'lucide-react';

import { Button } from '@/components/ui';

/**
 * Floats at the bottom while the form differs from the saved product, so Save stays
 * reachable however far the admin has scrolled into the Open*Facts JSON.
 */
export function SaveBar({
  visible,
  count,
  saving,
  onDiscard,
  onSave,
}: {
  visible: boolean;
  /** Number of changed fields, for the label. */
  count: number;
  saving: boolean;
  onDiscard: () => void;
  onSave: () => void;
}) {
  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
      <div
        role="toolbar"
        aria-label="Unsaved changes"
        className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-line bg-ink py-2 pr-2 pl-4 text-white shadow-2xl">
        <span className="pr-2 text-sm font-semibold whitespace-nowrap">
          Unsaved changes
          {count > 0 ? (
            <span className="tnum ml-1 font-normal text-white/60">({count})</span>
          ) : null}
        </span>
        <Button
          size="sm"
          variant="ghost"
          className="text-white/80 hover:bg-white/10 hover:text-white"
          onClick={onDiscard}
          disabled={saving}>
          <RotateCcw />
          Discard
        </Button>
        <Button size="sm" onClick={onSave} loading={saving}>
          {saving ? null : <Save />}
          Save changes
        </Button>
      </div>
    </div>
  );
}
