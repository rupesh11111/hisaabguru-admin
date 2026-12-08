'use client';

import { ChevronRight, LogOut, Menu } from 'lucide-react';
import Link from 'next/link';

import { Button, DropdownMenu } from '@/components/ui';
import type { CurrentUser } from '@/lib/types';

import { findNavItem } from './nav';

/** Sub-pages a section has, so a deep link reads "Products › New product". */
const CRUMB: Record<string, string> = {
  new: 'New',
  import: 'Bulk import',
};

export function Topbar({
  pathname,
  user,
  onOpenMenu,
  onSignOut,
}: {
  pathname: string;
  user: CurrentUser;
  onOpenMenu: () => void;
  onSignOut: () => void;
}) {
  const section = findNavItem(pathname);
  const rest = section && section.href !== '/' ? pathname.slice(section.href.length + 1) : '';
  const first = rest.split('/')[0] ?? '';
  const leaf = rest ? (CRUMB[first] ?? 'Details') : null;

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur md:px-6">
      <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" onClick={onOpenMenu}>
        <Menu />
      </Button>

      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
        {section ? (
          leaf ? (
            <>
              <Link href={section.href} className="font-semibold text-muted hover:text-ink">
                {section.label}
              </Link>
              <ChevronRight className="size-3.5 shrink-0 text-muted" />
              <span className="truncate font-semibold text-ink">{leaf}</span>
            </>
          ) : (
            <span className="font-semibold text-ink">{section.label}</span>
          )
        ) : null}
      </nav>

      <div className="ml-auto">
        <DropdownMenu
          label="Account"
          trigger={
            <span className="tnum flex size-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              {user.phoneNumber.replace(/\D/g, '').slice(-2)}
            </span>
          }
          items={[
            { label: user.phoneNumber, onSelect: () => {}, disabled: true },
            { label: 'Sign out', icon: <LogOut />, onSelect: onSignOut, separated: true },
          ]}
        />
      </div>
    </header>
  );
}
