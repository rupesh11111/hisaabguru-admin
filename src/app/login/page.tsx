'use client';

import { Lock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/components/ui';
import { ApiError, authApi, setToken } from '@/lib/api';
import { hasAdminAccess, useSession } from '@/lib/session';

import { BrandMark, BrandPanel } from './_components/brand-panel';
import { CodeStep } from './_components/code-step';
import { OTP_DIGITS } from './_components/otp-field';
import { PHONE_DIGITS, PhoneStep } from './_components/phone-step';

/** The API allows 5 OTP requests per 15 minutes, so resend is paced, not free. */
const RESEND_AFTER_S = 30;

// This page sits outside the admin layout, so there is no ToastProvider here: every
// message is shown inline in the card.
export default function LoginPage() {
  const router = useRouter();
  const { state, refresh } = useSession();

  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [debugCode, setDebugCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  // Already signed in with a valid admin session — skip the form entirely.
  useEffect(() => {
    if (state.status === 'authenticated' && hasAdminAccess(state.user)) {
      router.replace('/');
    }
  }, [state, router]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const sendOtp = async () => {
    if (phone.length !== PHONE_DIGITS || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.requestOtp(phone);
      setDebugCode(res.debugCode ?? null);
      setCode('');
      setStep('code');
      setResendIn(RESEND_AFTER_S);
      // After the step swap renders.
      setTimeout(() => codeRef.current?.focus(), 0);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send the OTP');
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value = code) => {
    if (value.length !== OTP_DIGITS || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.verifyOtp(phone, value);
      setToken(res.accessToken);
      await refresh();
      // The session provider re-reads /auth/me; the redirect above takes over once
      // it confirms admin access. A non-admin gets the message below instead.
      const me = await authApi.me();
      if (!hasAdminAccess(me)) {
        setToken(null);
        setError('This number does not have admin access.');
        return;
      }
      router.replace('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not verify the OTP');
    } finally {
      setBusy(false);
    }
  };

  const changeNumber = () => {
    setStep('phone');
    setCode('');
    setError(null);
    setDebugCode(null);
  };

  return (
    <main className="grid min-h-screen bg-ground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <BrandPanel />

      {/* Form panel */}
      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          {/* On phones the brand panel is hidden, so the card carries a compact header. */}
          <div className="mb-6 flex justify-center lg:hidden">
            <BrandMark />
          </div>

          <div className="rounded-2xl border border-line bg-surface p-7 shadow-lg sm:p-9">
            <StepDots step={step} />

            {step === 'phone' ? (
              <PhoneStep
                phone={phone}
                onPhone={(v) => {
                  setPhone(v);
                  if (error) setError(null);
                }}
                busy={busy}
                error={error}
                onSubmit={() => void sendOtp()}
              />
            ) : (
              <CodeStep
                phone={phone}
                code={code}
                codeRef={codeRef}
                onCode={(v) => {
                  setCode(v);
                  if (error) setError(null);
                  // A pasted or autofilled code signs in without an extra click.
                  if (v.length === OTP_DIGITS) void verify(v);
                }}
                debugCode={debugCode}
                busy={busy}
                error={error}
                resendIn={resendIn}
                onVerify={() => void verify()}
                onResend={() => void sendOtp()}
                onChangeNumber={changeNumber}
              />
            )}
          </div>

          <p className="mt-6 flex items-start justify-center gap-2 px-2 text-center text-xs text-muted">
            <Lock className="mt-px size-3.5 shrink-0" />
            <span>
              Access is limited to accounts with the admin permission. Every catalog change is
              recorded in the audit log.
            </span>
          </p>
        </div>
      </section>
    </main>
  );
}

function StepDots({ step }: { step: 'phone' | 'code' }) {
  return (
    <div className="flex items-center gap-2 text-xs font-semibold text-muted">
      <span className="h-1.5 w-8 rounded-full bg-brand" />
      <span
        className={cn('h-1.5 w-8 rounded-full transition', step === 'code' ? 'bg-brand' : 'bg-line')}
      />
      <span className="ml-1">Step {step === 'phone' ? 1 : 2} of 2</span>
    </div>
  );
}
