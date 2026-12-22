'use client';

import { Gift, RefreshCw, RotateCcw } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorNote,
  FilterSelect,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Tabs,
  useToast,
} from '@/components/ui';
import { referralsApi, type AdminReferral, type ReferralStatus } from '@/lib/api';
import { useUrlState } from '@/lib/use-url-state';

import { useFetch } from '@/lib/use-fetch';
import { useUrlSearch } from '@/lib/use-url-search';
import { referralColumns } from './referral-columns';

const STATUSES = ['PENDING', 'REWARDED', 'EXPIRED', 'REJECTED', 'ALL'] as const;
const SOURCES = ['', 'LINK', 'MANUAL'] as const;
const SORTS = ['claimed', 'window'] as const;
const PAGE_SIZES = [25, 50, 100] as const;

const DEFAULT_VIEW = {
  // Pending first: rejecting a fake one before the job pays it is the job of this page.
  status: 'PENDING' as string,
  q: '',
  source: '',
  sort: 'claimed',
  page: '1',
  size: '25',
};
type View = typeof DEFAULT_VIEW;

/** The API returns at most this many, newest first, per status filter. */
const API_CAP = 300;
const MIN_REASON = 3;

const nf = new Intl.NumberFormat('en-IN');

export function ReferralsView() {
  const toast = useToast();
  const [view, setUrl] = useUrlState(DEFAULT_VIEW, {
    status: STATUSES,
    source: SOURCES,
    sort: SORTS,
    size: PAGE_SIZES.map(String),
  });
  const setView = useCallback(
    (patch: Partial<View>) => setUrl('page' in patch ? patch : { ...patch, page: '1' }),
    [setUrl],
  );
  const commitSearch = useCallback((q: string) => setView({ q }), [setView]);
  const [search, setSearch] = useUrlSearch(view.q, commitSearch);

  // The status filter stays server-side (the API caps each answer), the rest is client-side.
  const status = view.status === 'ALL' ? undefined : (view.status as ReferralStatus);
  const { data, loading, error, reload } = useFetch(
    `referrals:${view.status}`,
    () => referralsApi.list(status),
    'Could not load referrals',
  );

  const [rejecting, setRejecting] = useState<AdminReferral | null>(null);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = view.q.trim().toLowerCase();
    const out = (data ?? []).filter(
      (r) =>
        (!view.source || r.source === view.source) &&
        (!q ||
          r.referrer.phoneNumber.includes(q) ||
          r.referee.phoneNumber.includes(q) ||
          (r.referrer.name ?? '').toLowerCase().includes(q) ||
          (r.referee.name ?? '').toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q)),
    );
    if (view.sort === 'window') {
      out.sort((a, b) => a.windowEndsAt.localeCompare(b.windowEndsAt));
    }
    return out;
  }, [data, view.q, view.source, view.sort]);

  const size = Number(view.size);
  const page = Math.max(1, Number(view.page) || 1);
  const rows = filtered.slice((page - 1) * size, page * size);
  const narrowed = Boolean(view.q || view.source);

  const openReject = useCallback((r: AdminReferral) => {
    setRejecting(r);
    setReason('');
    setTried(false);
  }, []);
  const columns = useMemo(() => referralColumns(openReject), [openReject]);

  const reject = async () => {
    if (!rejecting) return;
    setTried(true);
    if (reason.trim().length < MIN_REASON) return;
    setSaving(true);
    try {
      await referralsApi.reject(rejecting.id, reason.trim());
      toast.success(`Referral for ${rejecting.referee.phoneNumber} rejected.`);
      setRejecting(null);
      setReason('');
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reject failed');
    } finally {
      setSaving(false);
    }
  };

  // Only the open tab's count is known: the API answers one status at a time.
  const count = (s: string) =>
    view.status !== s ? undefined : loading || !data ? null : data.length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Referrals"
        description={
          <>
            Rewards are granted automatically by an API job (7 active days within 14 days). From
            here you can only reject a PENDING referral, e.g. a fake shop. To take back a reward
            already given, adjust the wallet on the user&apos;s page.
          </>
        }
        actions={
          <Button variant="secondary" onClick={reload} loading={loading && !!data}>
            {loading && data ? null : <RefreshCw />}
            Refresh
          </Button>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <Card flush className="overflow-hidden">
        <div className="px-5 pt-3">
          <Tabs
            value={view.status}
            onChange={(s) => setView({ status: s })}
            items={[
              { value: 'PENDING', label: 'Pending', count: count('PENDING'), highlight: true },
              { value: 'REWARDED', label: 'Rewarded', count: count('REWARDED') },
              { value: 'EXPIRED', label: 'Expired', count: count('EXPIRED') },
              { value: 'REJECTED', label: 'Rejected', count: count('REJECTED') },
              { value: 'ALL', label: 'All', count: count('ALL') },
            ]}
          />
          {data && data.length >= API_CAP ? (
            <p className="pt-2.5 text-xs text-muted">
              Showing the newest {nf.format(API_CAP)}; older referrals are not listed here.
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Name, phone number or referral code"
            className="lg:max-w-sm lg:flex-1"
          />
          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect
              label="Source"
              value={view.source}
              onChange={(source) => setView({ source })}
              options={[
                { value: '', label: 'Any' },
                { value: 'LINK', label: 'Link' },
                { value: 'MANUAL', label: 'Manual code' },
              ]}
            />
            {narrowed ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setView({ q: '', source: '' });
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
                { value: 'claimed', label: 'Newest claim first' },
                { value: 'window', label: 'Window ends soonest' },
              ]}
            />
          </div>
        </div>

        <div className="border-t border-line">
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(r) => r.id}
            loading={loading && !data}
            refreshing={loading && !!data}
            sortKey={view.sort}
            onSort={(sort) => setView({ sort })}
            empty={
              <EmptyState
                icon={<Gift />}
                title={narrowed ? 'No referrals match' : 'No referrals here'}
                description={
                  narrowed
                    ? 'Try another search, or clear the filters.'
                    : 'Referrals appear when a new shopkeeper signs up with someone’s code.'
                }
              />
            }
          />
        </div>

        {filtered.length > 0 ? (
          <div className="border-t border-line">
            <Pagination
              page={page}
              pageSize={size}
              total={filtered.length}
              pageSizes={[...PAGE_SIZES]}
              onPageChange={(p) => setView({ page: String(p) })}
              onPageSizeChange={(s) => setView({ size: String(s) })}
            />
          </div>
        ) : null}
      </Card>

      <ConfirmDialog
        open={rejecting !== null}
        title="Reject this referral?"
        message={`The referral for ${rejecting?.referee.phoneNumber ?? ''} will be rejected. No one gets a reward, and this cannot be undone.`}
        confirmLabel="Reject"
        loading={saving}
        onConfirm={() => void reject()}
        onCancel={() => {
          setRejecting(null);
          setReason('');
        }}>
        <Input
          label="Reason (required)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="E.g. same owner, fake shop"
          error={
            tried && reason.trim().length < MIN_REASON
              ? `At least ${MIN_REASON} characters.`
              : undefined
          }
          hint="Stored on the referral and shown in this list."
        />
      </ConfirmDialog>
    </div>
  );
}
