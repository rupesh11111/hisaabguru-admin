'use client';

import { useState } from 'react';

import { cn } from '@/components/ui';

export const OTP_DIGITS = 6;

export const digitsOnly = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);

/**
 * One real input under six visual boxes: paste, SMS autofill (`one-time-code`),
 * backspace and screen readers all behave like a normal text field.
 */
export function OtpField({
  value,
  onChange,
  disabled,
  invalid,
  inputRef,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">One-time code</span>
      <span className="relative block">
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(digitsOnly(e.target.value, OTP_DIGITS))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={OTP_DIGITS}
          disabled={disabled}
          aria-label="One-time code"
          aria-invalid={invalid}
          className="absolute inset-0 z-10 w-full cursor-text opacity-0"
        />
        <span aria-hidden className="grid grid-cols-6 gap-2">
          {Array.from({ length: OTP_DIGITS }, (_, i) => {
            const active =
              focused && (i === value.length || (i === OTP_DIGITS - 1 && value.length === OTP_DIGITS));
            return (
              <span
                key={i}
                className={cn(
                  'tnum flex h-12 items-center justify-center rounded-lg border bg-surface text-xl font-bold text-ink transition',
                  disabled && 'opacity-60',
                  invalid
                    ? 'border-danger bg-danger-tint/40'
                    : active
                      ? 'border-brand ring-4 ring-brand/10'
                      : value[i]
                        ? 'border-brand/50'
                        : 'border-line',
                )}>
                {value[i] ?? ''}
              </span>
            );
          })}
        </span>
      </span>
    </label>
  );
}
