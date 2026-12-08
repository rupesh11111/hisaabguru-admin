'use client';

import { ChevronsLeft, LogOut } from 'lucide-react';
import Link from 'next/link';

import { cn } from '@/components/ui';
import type { CurrentUser } from '@/lib/types';

import { isActive, type NavSection } from './nav';

const ROLE_LABEL: Record<string, string> = {
  SUPER_ADMIN: 'Super admin',
  ADMIN: 'Admin',
};

export function Sidebar({
  sections,
  pathname,
  badgeFor,
  user,
  collapsed,
  onToggleCollapse,
  onNavigate,
  onSignOut,
}: {
  sections: NavSection[];
  pathname: string;
  badgeFor: (href: string) => number | null;
  user: CurrentUser;
  collapsed: boolean;
  /** Absent in the mobile drawer, which does not collapse. */
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  const initial = user.phoneNumber.replace(/\D/g, '').slice(-2);

  return (
    <div className="sidebar-brand flex h-full flex-col text-white">
      <div className={cn('flex items-center gap-3 px-4 pt-5 pb-6', collapsed && 'justify-center px-0')}>
        {/* eslint-disable-next-line @next/next/no-img-element -- static 128px asset; next/image adds nothing here. */}
        <img src="/logo.png" alt="" width={36} height={36} className="size-9 shrink-0 rounded-xl" />
        {collapsed ? null : (
          <span className="min-w-0">
            <span className="block text-[15px] leading-tight font-extrabold">hisaabGuru</span>
            <span className="block text-[10.5px] font-bold tracking-wider uppercase opacity-70">
              Admin console
            </span>
          </span>
        )}
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-5 overflow-y-auto px-3">
        {sections.map((section, i) => (
          <div key={section.title ?? i} className="flex flex-col gap-0.5">
            {section.title && !collapsed ? (
              <p className="px-3 pb-1.5 text-[10.5px] font-bold tracking-wider text-white/50 uppercase">
                {section.title}
              </p>
            ) : null}
            {section.items.map((item) => {
              const active = isActive(item.href, pathname);
              const badge = badgeFor(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition',
                    collapsed && 'justify-center px-0',
                    active ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white',
                  )}>
                  {active ? (
                    <span className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r bg-accent" />
                  ) : null}
                  <Icon className="size-[18px] shrink-0" />
                  {collapsed ? null : <span className="flex-1 truncate">{item.label}</span>}
                  {badge ? (
                    <span
                      title="Products awaiting review"
                      className={cn(
                        'tnum rounded-full bg-accent px-1.5 text-[11px] leading-[18px] font-bold text-ink',
                        collapsed && 'absolute -top-0.5 right-1.5',
                      )}>
                      {badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-white/15 p-3">
        <div className={cn('flex items-center gap-2.5 rounded-lg p-2', collapsed && 'justify-center p-1')}>
          <span className="tnum flex size-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold">
            {initial}
          </span>
          {collapsed ? null : (
            <span className="min-w-0 flex-1">
              <span className="tnum block truncate text-[13px] font-semibold">{user.phoneNumber}</span>
              <span className="block text-[11px] text-white/65">
                {ROLE_LABEL[user.platformRole] ?? user.platformRole}
              </span>
            </span>
          )}
          {collapsed ? null : (
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="rounded-md p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white">
              <LogOut className="size-4" />
            </button>
          )}
        </div>
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg py-1.5 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white">
            <ChevronsLeft className={cn('size-4 transition', collapsed && 'rotate-180')} />
            {collapsed ? null : 'Collapse'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
