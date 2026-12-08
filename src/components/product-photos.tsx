'use client';

import { ImageOff, ImagePlus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';

import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorNote,
  PhotoViewer,
} from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { ProductDetail } from '@/lib/types';

/** The API's limits, repeated here only to fail fast before a slow upload. */
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 8;

/**
 * Rows predating `imageUrls` keep their one photo in `imageUrl`. Read through a
 * fallback, so such a row shows its photo instead of an empty list.
 */
function photosOf(product: ProductDetail): string[] {
  if (product.imageUrls?.length) return product.imageUrls;
  return product.imageUrl ? [product.imageUrl] : [];
}

/**
 * Catalog photos of a saved product. Uploads and removals apply immediately and reach
 * every shop, so they stay separate from the form's Save. Errors stay in this card:
 * unconfigured storage is a 503 here and must not take the rest of the page with it.
 */
export function ProductPhotos({
  product,
  onChange,
}: {
  product: ProductDetail;
  onChange: (updated: ProductDetail) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  /** The photo awaiting confirmation. */
  const [confirmUrl, setConfirmUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Index of the photo open full size. */
  const [viewing, setViewing] = useState<number | null>(null);

  const photos = photosOf(product);
  const full = photos.length >= MAX_PHOTOS;
  // Each response replaces the whole list, so two calls at once could undo each other.
  const busy = uploading || removing;

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Otherwise picking the same file again, say after a failure, fires no change event.
    e.target.value = '';
    if (!file) return;

    // `accept` only filters the picker; "All files" gets past it.
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Only JPEG, PNG or WebP photos are allowed.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(
        `Photo is ${(file.size / (1024 * 1024)).toFixed(1)} MB; the limit is 5 MB.`,
      );
      return;
    }

    setUploading(true);
    setError(null);
    try {
      onChange(await adminApi.addProductPhoto(product.id, file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!confirmUrl) return;
    setRemoving(true);
    setError(null);
    try {
      onChange(await adminApi.removeProductPhoto(product.id, confirmUrl));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Remove failed');
    } finally {
      setRemoving(false);
      setConfirmUrl(null);
    }
  };

  return (
    <Card
      title={`Photos (${photos.length}/${MAX_PHOTOS})`}
      subtitle="Shown in every shop, and applied as soon as you add or remove one. The first photo is the main one."
      actions={
        <>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choose photo"
            className="hidden"
            onChange={(e) => void upload(e)}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => input.current?.click()}
            loading={uploading}
            disabled={busy || full}>
            {uploading ? null : <ImagePlus />}
            {uploading ? 'Uploading…' : 'Add photo'}
          </Button>
        </>
      }>
      <div className="flex flex-col gap-4">
        {error ? <ErrorNote message={error} /> : null}

        {photos.length === 0 ? (
          <EmptyState
            icon={<ImageOff />}
            title="No photos yet"
            description="A clear front-of-pack photo is what shops see beside the name."
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((url, i) => (
              <li key={url} className="group relative">
                <button
                  type="button"
                  onClick={() => setViewing(i)}
                  aria-label={`View photo ${i + 1}`}
                  className="block w-full cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:outline-brand">
                  <Frame>
                    <Photo url={url} alt={`${product.name} photo ${i + 1}`} />
                  </Frame>
                </button>
                {i === 0 ? (
                  <span className="absolute top-1.5 left-1.5">
                    <Badge label="Main" tone="ok" />
                  </span>
                ) : null}
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-1.5 right-1.5 opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
                  onClick={() => setConfirmUrl(url)}
                  disabled={busy}
                  title="Remove photo"
                  aria-label={`Remove photo ${i + 1}`}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <p className="text-xs text-muted">
          {full
            ? `${MAX_PHOTOS} photo limit reached. Remove one before adding another.`
            : 'JPEG, PNG or WebP, up to 5 MB.'}
        </p>
      </div>

      {viewing !== null ? (
        <PhotoViewer
          photos={photos}
          startIndex={viewing}
          title={product.name}
          onClose={() => setViewing(null)}
        />
      ) : null}

      <ConfirmDialog
        open={confirmUrl !== null}
        title="Remove photo?"
        message="This photo will be removed from every shop, not just this screen."
        confirmLabel="Yes, remove"
        loading={removing}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmUrl(null)}>
        {confirmUrl ? (
          <span className="block size-32">
            <Frame>
              <Photo url={confirmUrl} alt={`${product.name} photo`} />
            </Frame>
          </span>
        ) : null}
      </ConfirmDialog>
    </Card>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <span className="block aspect-square w-full overflow-hidden rounded-lg border border-line bg-surface">
      {children}
    </span>
  );
}

/** Keyed by URL at its call site in the list, so a failure stays with its own photo. */
function Photo({ url, alt }: { url: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="flex size-full items-center justify-center bg-ground p-2 text-center text-xs text-muted">
        Photo failed to load
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- next/image throws on a host outside remotePatterns, which are fixed at build time; photos come from Cloudinary and from open-ended provider CDN hosts.
    <img
      src={url}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="size-full object-contain p-1"
    />
  );
}
