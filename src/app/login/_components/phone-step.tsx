'use client';

import { ArrowRight } from 'lucide-react';
import { useState } from 'react';

import { Button, cn, ErrorNote } from '@/components/ui';

export const PHONE_DIGITS = 10;

/** Autofill and paste bring "+91 98765 43210" or "098765…": keep the last 10 digits. */
export const phoneDigits = (v: string) => {
  const d = v.replace(/\D/g, '');
  return d.length > PHONE_DIGITS ? d.slice(-PHONE_DIGITS) : d;
};

export function PhoneStep({
  phone,
  onPhone,
  busy,
  error,
  onSubmit,
}: {
  phone: string;
  onPhone: (v: string) => void;
  busy: boolean;
  error: string | null;
  onSubmit: () => void;
}) {
  // Inline hint only after the field has been left half-filled, never while typing.
  const [touched, setTouched] = useState(false);
  const incomplete = touched && phone.length > 0 && phone.length < PHONE_DIGITS;
  const invalid = Boolean(error) || incomplete;

  return (
    <>
      <h1 className="mt-4 text-2xl font-black tracking-tight text-ink">Sign in</h1>
      <p className="mt-1 text-sm text-muted">
        Enter the mobile number that has admin access. We&apos;ll send a one-time code.
      </p>

      <form
        className="mt-7 flex flex-col gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          onSubmit();
        }}>
        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-sm font-semibold text-ink">
            Mobile number
            <span className="tnum text-xs font-medium text-muted">
              {phone.length}/{PHONE_DIGITS}
            </span>
          </span>
          <span
            className={cn(
              'flex items-stretch overflow-hidden rounded-lg border bg-surface transition focus-within:ring-4',
              invalid
                ? 'border-danger focus-within:ring-danger/10'
                : 'border-line focus-within:border-brand focus-within:ring-brand/10',
            )}>
            <span className="flex items-center border-r border-line bg-surface-alt px-3 text-sm font-semibold text-muted">
              +91
            </span>
            <input
              value={phone}
              onChange={(e) => onPhone(phoneDigits(e.target.value))}
              onBlur={() => setTouched(true)}
              placeholder="98765 43210"
              inputMode="numeric"
              autoComplete="tel-national"
              autoFocus
              aria-invalid={invalid}
              aria-describedby={incomplete ? 'phone-hint' : undefined}
              className="tnum min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base tracking-wide text-ink outline-none placeholder:text-muted/50"
            />
          </span>
          {incomplete ? (
            <span id="phone-hint" className="text-xs font-medium text-danger">
              Enter all {PHONE_DIGITS} digits of the mobile number.
            </span>
          ) : null}
        </label>

        {error ? <ErrorNote message={error} /> : null}

        <Button
          type="submit"
          loading={busy}
          disabled={phone.length !== PHONE_DIGITS}
          className="h-11 text-[15px]">
          {busy ? 'Sending code…' : 'Send OTP'}
          {busy ? null : <ArrowRight />}
        </Button>
      </form>
    </>
  );
}
