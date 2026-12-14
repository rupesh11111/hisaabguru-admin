'use client';

import { Printer } from 'lucide-react';
import { useState } from 'react';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorNote,
  PageHeader,
  SearchInput,
  Skeleton,
  Table,
  Td,
  Th,
  useToast,
} from '@/components/ui';
import { invoicesApi, type InvoiceSummary } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { isSuperAdmin, useSession } from '@/lib/session';
import { useFetch } from '@/lib/use-fetch';
import { useUrlSearch } from '@/lib/use-url-search';

import { BillingProfileCard } from './billing-profile-card';
import { printHtml } from './print-html';

const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function InvoicesView() {
  const toast = useToast();
  const { state } = useSession();
  const isSuper = state.status === 'authenticated' && isSuperAdmin(state.user);

  const profile = useFetch('billing-profile', () => invoicesApi.profile(), 'Could not load');

  // The box updates at once; the query (and the request) follows after a pause.
  const [q, setQ] = useState('');
  const [search, setSearch] = useUrlSearch(q, setQ);
  // Pages loaded past the first, for "Load more"; reset whenever the search changes.
  const [more, setMore] = useState<{ q: string; items: InvoiceSummary[]; cursor: string | null } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const first = useFetch(`invoices:${q}`, () => invoicesApi.page(q), 'Could not load invoices');

  const extra = more?.q === q ? more : null;
  const rows = first.data ? [...first.data.items, ...(extra?.items ?? [])] : null;
  const cursor = extra ? extra.cursor : (first.data?.nextCursor ?? null);

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await invoicesApi.page(q, cursor);
      setMore({ q, items: [...(extra?.items ?? []), ...page.items], cursor: page.nextCursor });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load');
    } finally {
      setLoadingMore(false);
    }
  };

  const print = (id: string) => {
    printHtml(() => invoicesApi.document(id)).catch((err: unknown) =>
      toast.error(err instanceof Error ? err.message : 'Could not open the invoice'),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="GST invoices"
        description="Issued by the API on its own: an invoice for every plan payment kept, a credit note for every refund. Plan prices include 18% GST."
      />

      {profile.error ? <ErrorNote message={profile.error} /> : null}
      {profile.loading && !profile.data ? (
        <Skeleton className="h-64" />
      ) : !profile.error ? (
        <BillingProfileCard
          key={profile.data?.updatedAt ?? 'none'}
          current={profile.data}
          canEdit={isSuper}
          onSaved={() => {
            profile.reload();
            first.reload();
          }}
        />
      ) : null}

      <Card
        title="Issued documents"
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Number, phone or name" />}>
        {first.error ? <ErrorNote message={first.error} /> : null}
        {first.loading && rows === null ? (
          <Skeleton className="h-40" />
        ) : rows && rows.length === 0 ? (
          <EmptyState title="No invoices yet" description="They appear here as plan payments come in." />
        ) : rows ? (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Number</Th>
                  <Th>Date</Th>
                  <Th>Buyer</Th>
                  <Th>For</Th>
                  <Th align="right">Total</Th>
                  <Th align="right"> </Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <Td>
                      <span className="font-mono font-semibold">{r.number}</span>{' '}
                      {r.kind === 'CREDIT_NOTE' ? <Badge tone="danger" label="Credit note" /> : null}
                    </Td>
                    <Td>{fmtDateTime(r.issuedAt)}</Td>
                    <Td>
                      {r.buyerName}
                      <span className="block text-xs text-muted">{r.buyerPhone}</span>
                    </Td>
                    <Td className="max-w-80 text-muted">{r.description}</Td>
                    <Td align="right" className="tnum font-semibold">
                      {r.kind === 'CREDIT_NOTE' ? '−' : ''}
                      {rupees(r.total)}
                    </Td>
                    <Td align="right">
                      <Button size="sm" variant="secondary" onClick={() => print(r.id)}>
                        <Printer /> Print
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {cursor ? (
              <div className="mt-8 flex justify-center">
                <Button variant="secondary" loading={loadingMore} onClick={() => void loadMore()}>
                  Load more
                </Button>
              </div>
            ) : null}
          </>
        ) : null}
      </Card>
    </div>
  );
}
