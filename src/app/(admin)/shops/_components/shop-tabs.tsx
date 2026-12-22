'use client';

import type { ReactNode } from 'react';

import { Tabs } from '@/components/ui';
import type { ShopDetail } from '@/lib/types';
import { useUrlState } from '@/lib/use-url-state';

import { BillsTab } from './data/bills-tab';
import { CustomersTab } from './data/customers-tab';
import { HisaabTab } from './data/hisaab-tab';
import { PurchasesTab } from './data/purchases-tab';
import { ReadOnlyNote } from './data/shared';
import { StockTab } from './data/stock-tab';
import { SuppliersTab } from './data/suppliers-tab';

const TABS = [
  'overview',
  'bills',
  'customers',
  'stock',
  'suppliers',
  'purchases',
  'hisaab',
] as const;
type Tab = (typeof TABS)[number];
const DEFAULT_VIEW = { tab: 'overview' as string };

/**
 * The shop page's tabs: `overview` is the page as it always was; the rest are the shop's
 * own books, read-only, shown only to an admin holding `shops:data`.
 */
export function ShopTabs({
  shop,
  canSeeData,
  overview,
}: {
  shop: ShopDetail;
  canSeeData: boolean;
  overview: ReactNode;
}) {
  const [view, setView] = useUrlState(DEFAULT_VIEW, { tab: TABS });
  const tab = (canSeeData ? view.tab : 'overview') as Tab;
  if (!canSeeData) return <>{overview}</>;

  const c = shop.counts;
  return (
    <div className="flex flex-col gap-5">
      <Tabs<Tab>
        value={tab}
        onChange={(next) => setView({ tab: next })}
        items={[
          { value: 'overview', label: 'Overview' },
          { value: 'bills', label: 'Bills', count: c.bills },
          { value: 'customers', label: 'Customers', count: c.customers },
          { value: 'stock', label: 'Stock', count: c.inventory },
          { value: 'suppliers', label: 'Suppliers', count: c.suppliers },
          { value: 'purchases', label: 'Purchases' },
          { value: 'hisaab', label: 'Hisaab' },
        ]}
      />
      {tab === 'overview' ? (
        overview
      ) : (
        <div className="flex flex-col gap-4">
          <ReadOnlyNote />
          {tab === 'bills' ? <BillsTab shopId={shop.id} /> : null}
          {tab === 'customers' ? <CustomersTab shopId={shop.id} /> : null}
          {tab === 'stock' ? <StockTab shopId={shop.id} /> : null}
          {tab === 'suppliers' ? <SuppliersTab shopId={shop.id} /> : null}
          {tab === 'purchases' ? <PurchasesTab shopId={shop.id} /> : null}
          {tab === 'hisaab' ? <HisaabTab shopId={shop.id} /> : null}
        </div>
      )}
    </div>
  );
}
