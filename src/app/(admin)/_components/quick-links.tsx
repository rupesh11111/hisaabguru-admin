import {
  ArrowRight,
  Gift,
  KeyRound,
  Package,
  Rocket,
  Store,
  Upload,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';

import { Card } from '@/components/ui';

const LINKS: Array<{ href: string; label: string; hint: string; icon: LucideIcon }> = [
  { href: '/products', label: 'Products', hint: 'Review and edit the catalog', icon: Package },
  { href: '/products/import', label: 'Bulk import', hint: 'Add products from a file', icon: Upload },
  { href: '/shops', label: 'Shops', hint: 'Browse every shop', icon: Store },
  { href: '/users', label: 'Users', hint: 'Accounts, plans and wallets', icon: Users },
  { href: '/plans', label: 'Plans', hint: 'Limits and pricing', icon: WalletCards },
  { href: '/referrals', label: 'Referrals', hint: 'Pending and paid referrals', icon: Gift },
  { href: '/app-release', label: 'App release', hint: 'Update prompts and minimum version', icon: Rocket },
  { href: '/roles', label: 'Roles', hint: 'Who can do what', icon: KeyRound },
];

export function QuickLinks() {
  return (
    <Card title="Quick links" subtitle="Jump to the main sections.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LINKS.map(({ href, label, hint, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-3 transition hover:border-brand/40 hover:bg-brand-tint/40">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ground text-muted transition group-hover:bg-brand-tint group-hover:text-brand-deep">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">{label}</span>
              <span className="block truncate text-xs text-muted">{hint}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted opacity-0 transition group-hover:opacity-100" />
          </Link>
        ))}
      </div>
    </Card>
  );
}
