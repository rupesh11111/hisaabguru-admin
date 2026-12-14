'use client';

import { ArrowLeft, RefreshCw, RotateCcw, WalletCards } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorNote,
  FilterSelect,
  Notice,
  PageHeader,
  SearchInput,
  Skeleton,
  Tabs,
  useToast,
} from '@/components/ui';
import { plansApi } from '@/lib/api';
import type { SubscriptionPlan } from '@/lib/types';
import { useUrlState } from '@/lib/use-url-state';

import { useFetch } from '@/lib/use-fetch';
import { useUrlSearch } from '@/lib/use-url-search';
import { planColumns, type PlanAction } from './plan-columns';
import { PlanEditor } from './plan-editor';

const SHOW = ['active', 'archived', 'all'] as const;
const SORTS = ['priority', 'subscribers', 'name'] as const;

const DEFAULT_VIEW = {
  show: 'active' as string,
  q: '',
  sort: 'priority',
  /** Id of the plan open in the editor; blank shows the list. */
  edit: '',
};

const nf = new Intl.NumberFormat('en-IN');

export function PlansView() {
  const toast = useToast();
  const [view, setView] = useUrlState(DEFAULT_VIEW, { show: SHOW, sort: SORTS });
  const commitSearch = useCallback((q: string) => setView({ q }), [setView]);
  const [search, setSearch] = useUrlSearch(view.q, commitSearch);

  // Plans are few, so every plan (archived included) is fetched once and the tabs,
  // search and sort run here.
  const { data, loading, error, reload } = useFetch(
    'plans',
    () => plansApi.list(true),
    'Could not load plans',
  );
  const plans = useMemo(() => data ?? [], [data]);

  const [archiving, setArchiving] = useState<SubscriptionPlan | null>(null);
  const [acting, setActing] = useState(false);
  // Shown on the list after a price change left autopay customers on their old price.
  const [notice, setNotice] = useState<string | null>(null);

  const counts = useMemo(() => {
    const archived = plans.filter((p) => p.archivedAt).length;
    return { active: plans.length - archived, archived, all: plans.length };
  }, [plans]);

  const rows = useMemo(() => {
    const q = view.q.trim().toLowerCase();
    const out = plans.filter(
      (p) =>
        (view.show === 'all' || (view.show === 'archived') === Boolean(p.archivedAt)) &&
        (!q || p.label.toLowerCase().includes(q) || p.key.toLowerCase().includes(q)),
    );
    out.sort((a, b) =>
      view.sort === 'subscribers'
        ? b.subscribersCount - a.subscribersCount
        : view.sort === 'name'
          ? a.label.localeCompare(b.label)
          : a.priority - b.priority,
    );
    return out;
  }, [plans, view.q, view.show, view.sort]);

  const restore = useCallback(
    async (p: SubscriptionPlan) => {
      try {
        await plansApi.restore(p.id);
        toast.success(`"${p.label}" restored.`);
        reload();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not change archive status');
      }
    },
    [toast, reload],
  );

  const onAction = useCallback(
    (action: PlanAction, p: SubscriptionPlan) => {
      if (action === 'edit') setView({ edit: p.id });
      else if (action === 'archive') setArchiving(p);
      else void restore(p);
    },
    [setView, restore],
  );
  const columns = useMemo(() => planColumns(onAction), [onAction]);

  const archive = async () => {
    if (!archiving) return;
    setActing(true);
    try {
      await plansApi.archive(archiving.id);
      toast.success(`"${archiving.label}" archived.`);
      setArchiving(null);
      reload();
    } catch (err) {
      setArchiving(null);
      toast.error(err instanceof Error ? err.message : 'Could not change archive status');
    } finally {
      setActing(false);
    }
  };

  // ----- Editor -----
  if (view.edit) {
    const plan = plans.find((p) => p.id === view.edit);
    const close = () => setView({ edit: '' });
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title={plan ? `Edit ${plan.label}` : 'Edit plan'}
          description="Limits and pricing are changed here — no app restart needed."
          actions={
            <Button variant="secondary" onClick={close}>
              <ArrowLeft />
              All plans
            </Button>
          }
        />
        {error ? <ErrorNote message={error} /> : null}
        {plan ? (
          <PlanEditor
            // Remounts after a save, so the form restarts from what the API now holds.
            key={`${plan.id}:${plan.updatedAt}`}
            plan={plan}
            onClose={close}
            onSaved={(n) => {
              setNotice(n);
              reload();
              close();
            }}
          />
        ) : data && !loading ? (
          <Card>
            <EmptyState
              icon={<WalletCards />}
              title="Plan not found"
              description="It may have been deleted, or the link is out of date."
              action={<Button onClick={close}>Back to plans</Button>}
            />
          </Card>
        ) : !error ? (
          <Card>
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    );
  }

  // ----- List -----
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Subscription plans"
        description={
          data ? (
            <>
              <span className="tnum">{nf.format(counts.active)}</span> active plans ·{' '}
              <span className="tnum">
                {nf.format(plans.reduce((n, p) => n + p.subscribersCount, 0))}
              </span>{' '}
              subscribers. Limits and pricing are changed here — no app restart needed.
            </>
          ) : (
            'Limits and pricing are changed here — no app restart needed.'
          )
        }
        actions={
          <Button variant="secondary" onClick={reload} loading={loading && !!data}>
            {loading && data ? null : <RefreshCw />}
            Refresh
          </Button>
        }
      />

      {error ? <ErrorNote message={error} /> : null}
      {notice ? <Notice message={notice} onDismiss={() => setNotice(null)} /> : null}

      <Card flush className="overflow-hidden">
        <div className="px-5 pt-3">
          <Tabs
            value={view.show}
            onChange={(show) => setView({ show })}
            items={[
              { value: 'active', label: 'Active', count: data ? counts.active : null },
              { value: 'archived', label: 'Archived', count: data ? counts.archived : null },
              { value: 'all', label: 'All', count: data ? counts.all : null },
            ]}
          />
        </div>

        <div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search plan name or key"
            className="lg:max-w-sm lg:flex-1"
          />
          {view.q ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setView({ q: '' });
              }}>
              <RotateCcw />
              Clear
            </Button>
          ) : null}
          <div className="lg:ml-auto">
            <FilterSelect
              label="Sort"
              value={view.sort}
              onChange={(sort) => setView({ sort })}
              options={[
                { value: 'priority', label: 'Priority' },
                { value: 'subscribers', label: 'Most subscribers' },
                { value: 'name', label: 'Name A–Z' },
              ]}
            />
          </div>
        </div>

        <div className="border-t border-line">
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(p) => p.id}
            loading={loading && !data}
            refreshing={loading && !!data}
            skeletonRows={4}
            sortKey={view.sort}
            onSort={(sort) => setView({ sort })}
            onRowClick={(p) => setView({ edit: p.id })}
            empty={
              <EmptyState
                icon={<WalletCards />}
                title={view.q ? 'No plans match' : 'No plans here'}
                description={
                  view.q
                    ? 'Try another search.'
                    : view.show === 'archived'
                      ? 'Archived plans appear here.'
                      : undefined
                }
              />
            }
          />
        </div>
      </Card>

      <ConfirmDialog
        open={archiving !== null}
        title={`Archive "${archiving?.label ?? ''}"?`}
        message="An archived plan cannot be assigned to anyone. You can restore it later from the Archived tab."
        confirmLabel="Archive"
        loading={acting}
        onConfirm={() => void archive()}
        onCancel={() => setArchiving(null)}
      />
    </div>
  );
}

