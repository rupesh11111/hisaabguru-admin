'use client';

import { RotateCcw, Store } from 'lucide-react';
import { useRouter } from 'next/navigation';

import {
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorNote,
  FilterSelect,
  PageHeader,
  Pagination,
  SearchInput,
} from '@/components/ui';

import { DEFAULT_VIEW, FILTER_KEYS, PAGE_SIZES, useShopsQuery } from '../_lib/use-shops-query';
import { shopColumns } from './shop-columns';

const nf = new Intl.NumberFormat('en-IN');

export function ShopsView() {
  const router = useRouter();
  const { view, setView, search, setSearch, total, matched, rows, page, size, cities, loading, error } =
    useShopsQuery();

  const filtered = search.trim() !== '' || FILTER_KEYS.some((k) => k !== 'q' && view[k] !== DEFAULT_VIEW[k]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Shops"
        description={
          total === null ? (
            'Every shop registered on hisaabGuru'
          ) : (
            <>
              <span className="tnum">{nf.format(total)}</span> registered shop{total === 1 ? '' : 's'}
              {filtered ? (
                <>
                  {' · '}
                  <span className="tnum font-semibold text-ink">{nf.format(matched)}</span> match
                </>
              ) : null}
            </>
          )
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <Card flush className="overflow-hidden">
        <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Shop name, city, owner or phone"
            className="lg:max-w-sm lg:flex-1"
          />
          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect
              label="City"
              value={view.city}
              onChange={(city) => setView({ city })}
              options={[
                { value: '', label: 'Any' },
                // Keep a city from the URL selectable even before the list has loaded.
                ...(view.city && !cities.includes(view.city) ? [view.city] : []).map((c) => ({
                  value: c,
                  label: c,
                })),
                ...cities.map((c) => ({ value: c, label: c })),
              ]}
            />
            <FilterSelect
              label="Activity"
              value={view.activity}
              onChange={(activity) => setView({ activity })}
              options={[
                { value: '', label: 'Any' },
                { value: 'billing', label: 'Has bills' },
                { value: 'idle', label: 'No bills yet' },
              ]}
            />
            {filtered ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setView({ q: '', city: '', activity: '' });
                }}>
                <RotateCcw />
                Clear
              </Button>
            ) : null}
          </div>
          <div className="lg:ml-auto">
            <FilterSelect
              label="Sort"
              value={view.sort}
              onChange={(sort) => setView({ sort })}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'name', label: 'Name A–Z' },
                { value: 'bills', label: 'Most bills' },
                { value: 'items', label: 'Most items' },
                { value: 'members', label: 'Most members' },
              ]}
            />
          </div>
        </div>

        <div className="border-t border-line">
          <DataTable
            columns={shopColumns}
            rows={rows}
            getRowId={(s) => s.id}
            loading={loading}
            sortKey={view.sort}
            onSort={(sort) => setView({ sort })}
            onRowClick={(s) => router.push(`/shops/${s.id}`)}
            empty={
              <EmptyState
                icon={<Store />}
                title={filtered ? 'No shops match' : 'No shops yet'}
                description={
                  filtered
                    ? 'Try another search, or clear the filters.'
                    : 'Shops appear here once a shopkeeper signs up in the app.'
                }
              />
            }
          />
        </div>

        {matched > 0 ? (
          <div className="border-t border-line">
            <Pagination
              page={page}
              pageSize={size}
              total={matched}
              pageSizes={[...PAGE_SIZES]}
              onPageChange={(p) => {
                setView({ page: String(p) });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPageSizeChange={(s) => setView({ size: String(s) })}
            />
          </div>
        ) : null}
      </Card>
    </div>
  );
}
