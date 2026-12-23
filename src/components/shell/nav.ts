import {
  Database,
  FileText,
  Gift,
  KeyRound,
  LayoutDashboard,
  Package,
  Rocket,
  Shapes,
  Store,
  TrendingUp,
  Tags,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Maps every table, so only SUPER_ADMIN (`*`) sees it; the API enforces the same. */
  superAdminOnly?: boolean;
};

export type NavSection = { title: string | null; items: NavItem[] };

/** The one list of admin pages: sidebar, mobile drawer and topbar title all read it. */
export const NAV: NavSection[] = [
  {
    title: null,
    items: [{ href: '/', label: 'Overview', icon: LayoutDashboard }],
  },
  {
    title: 'Catalog',
    items: [
      { href: '/products', label: 'Products', icon: Package },
      { href: '/catalog-options', label: 'Categories, Units, Packs & Sizes', icon: Tags },
      { href: '/shop-types', label: 'Shop types', icon: Shapes },
    ],
  },
  {
    title: 'Business',
    items: [
      { href: '/shops', label: 'Shops', icon: Store },
      { href: '/users', label: 'Users', icon: Users },
      { href: '/signups', label: 'Sign-ups by source', icon: TrendingUp },
      { href: '/plans', label: 'Plans', icon: WalletCards },
      { href: '/referrals', label: 'Referrals', icon: Gift },
      { href: '/invoices', label: 'GST invoices', icon: FileText },
    ],
  },
  {
    title: 'System',
    items: [
      { href: '/app-release', label: 'App release', icon: Rocket },
      { href: '/roles', label: 'Roles', icon: KeyRound },
      { href: '/database', label: 'Database', icon: Database, superAdminOnly: true },
    ],
  },
];

export function isActive(href: string, pathname: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** The nav entry a path belongs to, for the topbar title. */
export function findNavItem(pathname: string): NavItem | undefined {
  return NAV.flatMap((s) => s.items).find((i) => isActive(i.href, pathname));
}
