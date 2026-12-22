'use client';

import { RotateCcw, UserRound } from 'lucide-react';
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
  Tabs,
} from '@/components/ui';

import { STATUS_LABEL } from '../_lib/tones';
import { DEFAULT_VIEW, FILTER_KEYS, PAGE_SIZES, STATUSES, useUsersQuery } from '../_lib/use-users-query';
import { userColumns } from './user-columns';

const nf = new Intl.NumberFormat('en-IN');

export function UsersView() {
  const router = useRouter();
  const { view, setView, search, setSearch, roleCounts, matched, rows, page, size, tiers, loading, error } =
    useUsersQuery();

  const filtered = search.trim() !== '' || FILTER_KEYS.some((k) => k !== 'q' && view[k] !== DEFAULT_VIEW[k]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Users"
        description={
          roleCounts ? (
            <>
              <span className="tnum">{nf.format(roleCounts.all)}</span> registered user
              {roleCounts.all === 1 ? '' : 's'}
              {roleCounts.admins ? (
                <>
                  {' · '}
                  <span className="tnum font-semibold text-ink">{nf.format(roleCounts.admins)}</span>{' '}
                  with admin access
                </>
              ) : null}
            </>
          ) : (
            'Everyone who has signed in with a phone number'
          )
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <Card flush className="overflow-hidden">
        <div className="px-5 pt-3">
          <Tabs
            value={view.role}
            onChange={(role) => setView({ role })}
            items={[
              { value: 'all', label: 'All', count: roleCounts?.all ?? null },
              { value: 'admins', label: 'Admins', count: roleCounts?.admins ?? null },
              { value: 'users', label: 'Users', count: roleCounts?.users ?? null },
            ]}
          />
        </div>

        <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Name, phone, shop or role"
            className="lg:max-w-sm lg:flex-1"
          />
          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect
              label="Plan"
              value={view.tier}
              onChange={(tier) => setView({ tier })}
              options={[
                { value: '', label: 'Any' },
                // Keep a plan from the URL selectable even before the list has loaded.
                ...(view.tier && !tiers.includes(view.tier) ? [view.tier] : []).map((t) => ({
                  value: t,
                  label: t,
                })),
                ...tiers.map((t) => ({ value: t, label: t })),
              ]}
            />
            <FilterSelect
              label="Status"
              value={view.status}
              onChange={(status) => setView({ status })}
              options={STATUSES.map((s) => ({
                value: s as string,
                label: s === '' ? 'Any' : STATUS_LABEL[s],
              }))}
            />
            <FilterSelect
              label="Shops"
              value={view.shops}
              onChange={(shops) => setView({ shops })}
              options={[
                { value: '', label: 'Any' },
                { value: 'owner', label: 'Owns a shop' },
                { value: 'member', label: 'Staff only' },
                { value: 'none', label: 'No shop' },
              ]}
            />
            {filtered ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setView({ q: '', tier: '', status: '', shops: '' });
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
                { value: 'active', label: 'Recently active' },
                { value: 'name', label: 'Name (A–Z)' },
                { value: 'phone', label: 'Phone number' },
                { value: 'expiry', label: 'Expiring soonest' },
                { value: 'shops', label: 'Most shops owned' },
                { value: 'memberships', label: 'Most memberships' },
              ]}
            />
          </div>
        </div>

        <div className="border-t border-line">
          <DataTable
            columns={userColumns}
            rows={rows}
            getRowId={(u) => u.id}
            loading={loading}
            sortKey={view.sort}
            onSort={(sort) => setView({ sort })}
            onRowClick={(u) => router.push(`/users/${u.id}`)}
            empty={
              <EmptyState
                icon={<UserRound />}
                title={filtered || view.role !== 'all' ? 'No users match' : 'No users yet'}
                description={
                  filtered
                    ? 'Try another search, or clear the filters.'
                    : 'Users appear here after their first sign-in.'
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
