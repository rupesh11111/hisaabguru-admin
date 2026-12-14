'use client';

import { AlertCircle, Check, CheckCircle2, Copy, Info, X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';

import { Button } from './button';
import { cn } from './cn';

/**
 * An error message is lines (see `lib/api-errors.ts`): the first is the headline, the
 * rest explain what happened, what to check and which request failed.
 */
function MessageLines({ message, detailClass }: { message: string; detailClass: string }) {
  const [headline, ...details] = message.split('\n');
  return (
    <span className="min-w-0 flex-1">
      <span className="block font-semibold">{headline}</span>
      {details.length ? (
        <span className={cn('mt-1 flex flex-col gap-0.5 text-xs font-normal', detailClass)}>
          {details.map((line, i) => (
            <span
              key={i}
              className={cn(
                'break-words',
                line.startsWith('Request: ') && 'font-mono text-[11px] opacity-80',
              )}>
              {line}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

export function ErrorNote({ message }: { message: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger-tint px-3 py-2 text-sm text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <MessageLines message={message} detailClass="text-ink/80" />
      {message.includes('\n') ? (
        // So the whole explanation can be pasted to whoever fixes the API.
        <button
          type="button"
          aria-label="Copy error details"
          title="Copy error details"
          onClick={() => {
            void navigator.clipboard?.writeText(message).then(() => setCopied(true));
          }}
          className="shrink-0 rounded p-1 text-danger/70 transition hover:bg-danger/10 hover:text-danger">
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Something the admin must know after an action, kept on the page until dismissed (a
 * toast would vanish before it is read). Same lines format as `ErrorNote`.
 */
export function Notice({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border border-accent/40 bg-accent-tint px-3 py-2 text-sm text-ink">
      <Info className="mt-0.5 size-4 shrink-0 text-accent-deep" />
      <MessageLines message={message} detailClass="text-muted" />
      {onDismiss ? (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="shrink-0 rounded p-1 text-muted transition hover:text-ink">
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  tone = 'danger',
  loading,
  children,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  /** `danger` for destructive actions, `primary` for ordinary confirmations. */
  tone?: 'danger' | 'primary';
  loading?: boolean;
  /** Optional detail — e.g. a summary of exactly what is about to change. */
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  // Escape closes, matching every other dialog the admin has ever used. Bound only
  // while open so a background page never swallows the key.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      // Backdrop click cancels; clicks inside the panel must not bubble up to it.
      onClick={() => {
        if (!loading) onCancel();
      }}>
      <div
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-ink">{title}</h3>
        <p className="mt-2 text-sm text-muted">{message}</p>
        {children ? <div className="mt-4">{children}</div> : null}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading} autoFocus>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ----- Toasts -----

type Toast = { id: number; tone: 'success' | 'error'; message: string };
type ToastApi = { success: (message: string) => void; error: (message: string) => void };

const ToastContext = createContext<ToastApi | null>(null);
const TOAST_MS = 4500;
/** An explained error takes longer to read than "Saved". */
const ERROR_TOAST_MS = 12000;

/** Mount once around the app; pages call `useToast()`. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((all) => all.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (tone: Toast['tone'], message: string) => {
      const id = ++next.current;
      setToasts((all) => [...all.slice(-3), { id, tone, message }]);
      setTimeout(() => dismiss(id), tone === 'error' ? ERROR_TOAST_MS : TOAST_MS);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg',
              t.tone === 'success' ? 'border-ok/30' : 'border-danger/30',
            )}>
            {t.tone === 'success' ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
            )}
            <MessageLines message={t.message} detailClass="text-muted" />
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismiss(t.id)}
              className="rounded p-0.5 text-muted hover:text-ink">
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
