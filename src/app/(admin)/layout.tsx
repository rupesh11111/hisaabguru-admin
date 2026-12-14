'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { NAV } from '@/components/shell/nav';
import { Sidebar } from '@/components/shell/sidebar';
import { Topbar } from '@/components/shell/topbar';
import { Button, cn, Spinner, ToastProvider } from '@/components/ui';
import { usePendingProductCount } from '@/lib/catalog-events';
import { hasAdminAccess, isSuperAdmin, useSession } from '@/lib/session';

const COLLAPSE_KEY = 'hg-admin:sidebar-collapsed';
const COLLAPSE_EVENT = 'hg-admin:sidebar';

/** Same-tab toggles fire COLLAPSE_EVENT; other tabs fire `storage`. */
function subscribeCollapse(onChange: () => void) {
  window.addEventListener(COLLAPSE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(COLLAPSE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/**
 * Auth gate and app shell for everything under (admin).
 *
 * The redirect is a convenience, not the security boundary — every request is
 * independently authorized by the API's `admin:access` permission check, so a
 * user who forces their way to a route still gets 403s from the server.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { state, signOut } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(
    subscribeCollapse,
    () => localStorage.getItem(COLLAPSE_KEY) === '1',
    // No localStorage during prerender; the client corrects it on hydration.
    () => false,
  );
  const toggleCollapsed = useCallback(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '0' : '1');
    window.dispatchEvent(new Event(COLLAPSE_EVENT));
  }, [collapsed]);

  // The drawer remembers the page it was opened on, so navigating closes it.
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === pathname;
  const setDrawerOpen = (open: boolean) => setDrawerPath(open ? pathname : null);

  useEffect(() => {
    if (state.status === 'anonymous') router.replace('/login');
  }, [state.status, router]);

  const authed = state.status === 'authenticated';
  const pendingProducts = usePendingProductCount(
    authed && hasAdminAccess(state.user),
    pathname,
  );

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={28} />
      </div>
    );
  }
  if (state.status === 'anonymous') return null;

  const { user } = state;
  if (!hasAdminAccess(user)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-bold text-ink">No admin access</h1>
        <p className="max-w-sm text-sm text-muted">
          {user.phoneNumber} does not have the <code>admin:access</code> permission. Ask a
          SUPER_ADMIN to grant it.
        </p>
        <Button variant="secondary" onClick={signOut}>
          Sign out
        </Button>
      </div>
    );
  }

  const sections = NAV.map((s) => ({
    ...s,
    items: s.items.filter((i) => !i.superAdminOnly || isSuperAdmin(user)),
  })).filter((s) => s.items.length > 0);
  const badgeFor = (href: string) =>
    href === '/products' && pendingProducts ? pendingProducts : null;

  const sidebarProps = { sections, pathname, badgeFor, user, onSignOut: signOut };

  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <aside
          className={cn(
            'sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 md:block',
            collapsed ? 'w-[72px]' : 'w-60',
          )}>
          <Sidebar {...sidebarProps} collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
        </aside>

        {drawerOpen ? (
          <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawerOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-64 shadow-2xl">
              <Sidebar
                {...sidebarProps}
                collapsed={false}
                onNavigate={() => setDrawerOpen(false)}
              />
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            pathname={pathname}
            user={user}
            onOpenMenu={() => setDrawerOpen(true)}
            onSignOut={signOut}
          />
          <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 md:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
