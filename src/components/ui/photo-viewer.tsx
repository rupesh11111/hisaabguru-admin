'use client';

import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { cn } from './cn';

/**
 * Full-size photo popup: the chosen photo large, the rest as thumbnails underneath that
 * swap into the main view. Esc, a click outside the photo and the × close it; the arrow
 * keys step through. Rendered into `document.body`, so a table row or a card with
 * `overflow: hidden` cannot clip it.
 */
export function PhotoViewer({
  photos,
  startIndex = 0,
  title,
  onClose,
}: {
  photos: readonly string[];
  startIndex?: number;
  /** Shown above the photo and used as its alt text. */
  title: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(() => Math.min(Math.max(startIndex, 0), photos.length - 1));
  const count = photos.length;
  const step = (by: number) => setIndex((i) => (i + by + count) % count);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && count > 1) setIndex((i) => (i + 1) % count);
      else if (e.key === 'ArrowLeft' && count > 1) setIndex((i) => (i - 1 + count) % count);
    };
    window.addEventListener('keydown', onKey);
    // The page behind must not scroll while the popup is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [count, onClose]);

  const url = photos[index];
  if (url === undefined) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      // React bubbles portal events to the caller's tree: inside a table row, a click
      // here would otherwise also open the row.
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}>
      <button
        type="button"
        aria-label="Close"
        className="absolute top-4 right-4 flex size-10 items-center justify-center rounded-full bg-surface/15 text-white transition hover:bg-surface/30 focus-visible:outline-2 focus-visible:outline-white">
        <X className="size-5" />
      </button>

      <div
        className="flex max-w-full flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}>
        <p className="max-w-[min(90vw,48rem)] truncate text-center text-sm font-semibold text-white">
          {title}
          {count > 1 ? <span className="ml-2 font-normal text-white/70">{`${index + 1} / ${count}`}</span> : null}
        </p>

        <div className="relative flex items-center">
          {count > 1 ? <StepButton side="left" onClick={() => step(-1)} /> : null}
          {/* Keyed by URL so a failed photo's fallback does not stick to the next one. */}
          <LargePhoto key={url} url={url} alt={title} />
          {count > 1 ? <StepButton side="right" onClick={() => step(1)} /> : null}
        </div>

        {count > 1 ? (
          <ul className="flex max-w-[90vw] gap-2 overflow-x-auto p-1">
            {photos.map((thumb, i) => (
              <li key={thumb} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Photo ${i + 1}`}
                  aria-current={i === index}
                  className={cn(
                    'block size-16 overflow-hidden rounded-lg border-2 bg-surface transition',
                    i === index
                      ? 'border-brand ring-2 ring-white'
                      : 'border-transparent opacity-60 hover:opacity-100',
                  )}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- open-ended photo hosts, see product-photos.tsx */}
                  <img src={thumb} alt="" loading="lazy" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

function LargePhoto({ url, alt }: { url: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="flex h-[50vh] w-[min(80vw,32rem)] flex-col items-center justify-center gap-2 rounded-xl bg-surface text-sm text-muted">
        <ImageOff className="size-6" />
        Photo failed to load
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- open-ended photo hosts, see product-photos.tsx
    <img
      src={url}
      alt={alt}
      onError={() => setFailed(true)}
      className="max-h-[70vh] max-w-[min(90vw,56rem)] rounded-xl bg-surface object-contain shadow-2xl"
    />
  );
}

function StepButton({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Previous photo' : 'Next photo'}
      className={cn(
        'absolute z-10 flex size-10 items-center justify-center rounded-full bg-surface/90 text-ink shadow-lg transition hover:bg-surface',
        'focus-visible:outline-2 focus-visible:outline-brand',
        side === 'left' ? 'left-2' : 'right-2',
      )}>
      <Icon className="size-5" />
    </button>
  );
}
