'use client';

import { CheckCircle2, X, XCircle } from 'lucide-react';

import { Button } from '@/components/ui';

/** Floats at the bottom while rows are ticked, so the actions follow the scroll. */
export function BulkActionBar({
  count,
  max,
  onApprove,
  onReject,
  onClear,
}: {
  count: number;
  max: number;
  onApprove: () => void;
  onReject: () => void;
  onClear: () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
      <div
        role="toolbar"
        aria-label="Bulk actions"
        className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-line bg-ink py-2 pr-2 pl-4 text-white shadow-2xl">
        <span className="tnum pr-2 text-sm font-semibold whitespace-nowrap">
          {count} selected
          {count >= max ? <span className="ml-1 font-normal text-white/60">(max {max})</span> : null}
        </span>
        <Button size="sm" onClick={onApprove}>
          <CheckCircle2 />
          Approve
        </Button>
        <Button size="sm" variant="danger" onClick={onReject}>
          <XCircle />
          Reject
        </Button>
        <button
          type="button"
          aria-label="Clear selection"
          onClick={onClear}
          className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
