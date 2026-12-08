'use client';

import { ShieldCheck } from 'lucide-react';

import { Button, ErrorNote } from '@/components/ui';

import { OTP_DIGITS, OtpField } from './otp-field';

export function CodeStep({
  phone,
  code,
  onCode,
  codeRef,
  debugCode,
  busy,
  error,
  resendIn,
  onVerify,
  onResend,
  onChangeNumber,
}: {
  phone: string;
  code: string;
  onCode: (v: string) => void;
  codeRef: React.RefObject<HTMLInputElement | null>;
  debugCode: string | null;
  busy: boolean;
  error: string | null;
  resendIn: number;
  onVerify: () => void;
  onResend: () => void;
  onChangeNumber: () => void;
}) {
  return (
    <>
      <h1 className="mt-4 text-2xl font-black tracking-tight text-ink">Enter verification code</h1>
      <p className="mt-1 text-sm text-muted">
        We sent a {OTP_DIGITS}-digit code to{' '}
        <span className="tnum font-semibold text-ink">
          +91 {phone.slice(0, 5)} {phone.slice(5)}
        </span>
        .{' '}
        <button
          type="button"
          onClick={onChangeNumber}
          disabled={busy}
          className="font-semibold text-brand hover:text-brand-deep hover:underline disabled:opacity-50">
          Change
        </button>
      </p>

      <form
        className="mt-7 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          onVerify();
        }}>
        <OtpField
          inputRef={codeRef}
          value={code}
          disabled={busy}
          invalid={Boolean(error)}
          onChange={onCode}
        />

        {debugCode ? (
          <p className="rounded-lg border border-accent/40 bg-accent-tint px-3 py-2 text-xs text-ink">
            Dev mode code: <span className="tnum font-bold">{debugCode}</span>
          </p>
        ) : null}

        {error ? <ErrorNote message={error} /> : null}

        <Button
          type="submit"
          loading={busy}
          disabled={code.length !== OTP_DIGITS}
          className="h-11 text-[15px]">
          {busy ? null : <ShieldCheck />}
          {busy ? 'Verifying…' : 'Verify and sign in'}
        </Button>

        <p className="text-center text-sm text-muted">
          Didn&apos;t get it?{' '}
          {resendIn > 0 ? (
            <span className="tnum">Resend in {resendIn}s</span>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onResend}
              className="font-semibold text-brand hover:text-brand-deep hover:underline disabled:opacity-50">
              Resend OTP
            </button>
          )}
        </p>
      </form>
    </>
  );
}
