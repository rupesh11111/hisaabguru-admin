'use client';

import type { ButtonHTMLAttributes } from 'react';

import { cn } from './cn';
import { Spinner } from './spinner';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'icon';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-deep border-transparent shadow-sm',
  secondary: 'bg-surface text-ink hover:bg-ground border-line shadow-sm',
  danger: 'bg-danger text-white hover:brightness-90 border-transparent shadow-sm',
  ghost: 'bg-transparent text-muted hover:bg-ground hover:text-ink border-transparent',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-9 px-4 text-sm',
  icon: 'size-8 p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  children,
  className,
  disabled,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border font-semibold transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        'disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}>
      {loading ? <Spinner size={14} /> : null}
      {children}
    </button>
  );
}
