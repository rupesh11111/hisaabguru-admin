'use client';

import { Globe, Receipt, RefreshCw, Store, UserPlus } from 'lucide-react';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
  StatTile,
  Table,
  Td,
  Th,
} from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { SignupPeriod, SignupSourceRow } from '@/lib/types';
import { useFetch } from '@/lib/use-fetch';
import { useUrlState } from '@/lib/use-url-state';

const nf = new Intl.NumberFormat('en-IN');

const PERIODS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
] as const;

/**
 * Words for the website's page keys (`hisaabguru-website/src/lib/pages.ts`). Only labels:
 * a key that is not here is shown as it is, so a new website page still appears.
 */
const PAGE_LABEL: Record<string, string> = {
  home: 'Home',
  billing: 'Billing app',
  udhar: 'Udhar khata app',
  inventory: 'Stock app',
  kirana: 'Kirana store billing',
  medical: 'Medical store billing',
  fertilizer: 'Fertilizer shop billing',
  clothing: 'Clothing store billing',
  mobile: 'Mobile shop billing',
  hardware: 'Hardware shop billing',
  pricing: 'Pricing',
  formats: 'Bill formats',
  formatKirana: 'Bill format · kirana',
  formatMedical: 'Bill format · medical',
  formatFertilizer: 'Bill format · fertilizer',
  formatMobile: 'Bill format · mobile',
  formatCashMemo: 'Bill format · cash memo',
  guides: 'Guides',
  guideHisab: 'Guide · dukan ka hisab',
  guideGstBill: 'Guide · GST bill on mobile',
  guideCreditNote: 'Guide · credit note',
  guideLicence: 'Guide · khad-beej licence',
  guideChoose: 'Guide · choosing a billing app',
  guideRecover: 'Guide · getting udhar back',
  guideStock: 'Guide · stock ka hisab',
  guidePlainBill: 'Guide · bill without GST',
  compareVyapar: 'Compare · Vyapar',
  compareKhatabook: 'Compare · Khatabook',
  compareMyBillBook: 'Compare · myBillBook',
  about: 'About us',
};

const share = (part: number, whole: number) =>
  whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–';

export function SignupsView() {
  const [state, setState] = useUrlState({ days: '30' }, { days: PERIODS.map((p) => p.value) });
  const days = Number(state.days) as SignupPeriod;
  const { data, loading, error, reload } = useFetch(
    `signups:${days}`,
    () => adminApi.signups(days),
    'Could not load sign-ups',
  );
  const t = data?.totals;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sign-ups by source"
        description="New accounts, the website page they came from, and how many opened a shop and made a bill. Counts only: no name or number is shown."
        actions={
          <div className="flex items-end gap-3">
            <Select
              label="Period"
              value={state.days}
              options={PERIODS}
              onChange={(value) => setState({ days: value })}
            />
            <Button variant="secondary" onClick={reload} loading={loading && !!data}>
              {loading && data ? null : <RefreshCw />}
              Refresh
            </Button>
          </div>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {t ? (
          <>
            <StatTile label="New accounts" value={nf.format(t.signups)} icon={<UserPlus />} />
            <StatTile
              label="From the website"
              value={nf.format(t.fromWebsite)}
              hint={`${share(t.fromWebsite, t.signups)} of new accounts`}
              icon={<Globe />}
            />
            <StatTile
              label="Opened a shop"
              value={nf.format(t.openedShop)}
              hint={`${share(t.openedShop, t.signups)} of new accounts`}
              icon={<Store />}
            />
            <StatTile
              label="Made a bill"
              value={nf.format(t.madeBill)}
              hint={`${share(t.madeBill, t.signups)} of new accounts`}
              icon={<Receipt />}
            />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-5 shadow-sm">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-3 h-8 w-24" />
            </div>
          ))
        )}
      </div>

      <Card
        title="Where they came from"
        subtitle="A website link or the Play Store button tags the sign-up; the app keeps it for 30 days. Older and direct accounts show as not known.">
        {!data ? (
          <Skeleton className="h-40" />
        ) : data.rows.length === 0 ? (
          <EmptyState title="No new accounts in this period" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Came from</Th>
                <Th align="right">Sign-ups</Th>
                <Th align="right">Opened a shop</Th>
                <Th align="right">Made a bill</Th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={`${row.from ?? '-'}:${row.page ?? '-'}`}>
                  <Td>
                    <SourceName row={row} />
                  </Td>
                  <Td align="right" className="tnum font-semibold">
                    {nf.format(row.signups)}
                  </Td>
                  <Td align="right" className="tnum">
                    {nf.format(row.openedShop)}{' '}
                    <span className="text-muted">({share(row.openedShop, row.signups)})</span>
                  </Td>
                  <Td align="right" className="tnum">
                    {nf.format(row.madeBill)}{' '}
                    <span className="text-muted">({share(row.madeBill, row.signups)})</span>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}

function SourceName({ row }: { row: SignupSourceRow }) {
  if (!row.from) return <span className="text-muted">Direct / not known</span>;
  const label = row.page ? (PAGE_LABEL[row.page] ?? row.page) : 'Unknown page';
  return (
    <span className="flex items-center gap-2">
      {label}
      {row.from !== 'website' ? <Badge label={row.from} /> : null}
    </span>
  );
}
