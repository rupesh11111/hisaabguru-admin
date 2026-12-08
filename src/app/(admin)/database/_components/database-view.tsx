'use client';

import { Clock, Database, HardDrive, List, RefreshCw, Table2 } from 'lucide-react';
import { useMemo } from 'react';

import { SqlConsole } from '@/components/database/sql-console';
import {
  Badge,
  Button,
  Card,
  ErrorNote,
  PageHeader,
  Skeleton,
  StatTile,
  Tabs,
} from '@/components/ui';
import { fmtDateTime } from '@/lib/format';

import { fmtBytes } from '../_lib/format';
import {
  useDatabaseView,
  type OverviewSort,
  type TableTab,
} from '../_lib/use-database-view';
import { EnumDetail } from './enum-detail';
import { Explorer } from './explorer';
import { Overview } from './overview';
import { TableDetail } from './table-detail';

/**
 * The database, laid out like a database client: structure, read-only rows (secrets
 * redacted) and a read-only SQL console. SUPER_ADMIN only, enforced by the API.
 */
export function DatabaseView() {
  const {
    view,
    setUrl,
    search,
    setSearch,
    schema,
    error,
    refreshing,
    reload,
    openTable,
    openEnum,
    openOverview,
    openedFor,
  } = useDatabaseView();

  const q = search.trim().toLowerCase();
  const tables = useMemo(
    () =>
      (schema?.tables ?? []).filter(
        (t) =>
          !q ||
          t.table.toLowerCase().includes(q) ||
          t.model.toLowerCase().includes(q) ||
          t.columns.some((c) => c.column.toLowerCase().includes(q)),
      ),
    [schema, q],
  );
  const enums = useMemo(
    () => (schema?.enums ?? []).filter((e) => !q || e.name.toLowerCase().includes(q)),
    [schema, q],
  );

  const selectedEnum = view.enum ? schema?.enums.find((e) => e.name === view.enum) : undefined;
  const selectedTable =
    !selectedEnum && view.t ? schema?.tables.find((t) => t.table === view.t) : undefined;
  const opened = openedFor(selectedTable?.table ?? '');
  const totalBytes = schema?.tables.reduce((sum, t) => sum + (t.totalBytes ?? 0), 0) ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Database"
        description="Tables, rows and SQL — all read-only. Secret columns are never sent to the browser."
        actions={
          <>
            <span className="flex items-center gap-2">
              <Badge label="Read-only" tone="ok" dot />
              <Badge label="Super admin only" tone="accent" />
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={reload}
              loading={refreshing}
              disabled={!schema}>
              {refreshing ? null : <RefreshCw />}
              Refresh schema
            </Button>
          </>
        }
      />

      {error ? <ErrorNote message={error} /> : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {schema ? (
          <>
            <StatTile label="Tables" value={schema.tables.length} icon={<Table2 />} />
            <StatTile label="Enums" value={schema.enums.length} icon={<List />} />
            <StatTile label="Size on disk" value={fmtBytes(totalBytes)} icon={<HardDrive />} />
            <StatTile
              label="Schema read"
              value={fmtDateTime(schema.generatedAt)}
              icon={<Clock />}
              hint="Row counts marked ~ are Postgres estimates"
            />
          </>
        ) : error ? null : (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[6.5rem] rounded-xl" />)
        )}
      </div>

      <Tabs
        value={view.section as 'tables' | 'sql'}
        onChange={(section) => setUrl({ section })}
        items={[
          { value: 'tables', label: 'Tables', count: schema ? schema.tables.length : null },
          { value: 'sql', label: 'SQL console' },
        ]}
      />

      {view.section === 'sql' ? (
        <Card flush>
          <SqlConsole />
        </Card>
      ) : !schema ? (
        error ? null : <LoadingBrowser />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
          <Explorer
            tables={tables}
            enums={enums}
            search={search}
            onSearch={setSearch}
            selectedTable={selectedTable?.table ?? null}
            selectedEnum={selectedEnum?.name ?? null}
            onOverview={openOverview}
            onTable={(t) => openTable(t)}
            onEnum={openEnum}
          />
          <div className="min-w-0">
            {selectedTable ? (
              <TableDetail
                key={`${selectedTable.table}:${opened.seq}`}
                table={selectedTable}
                initialFilter={opened.filter}
                tab={view.tab as TableTab}
                onTab={(tab) => setUrl({ tab })}
                onOpenTable={openTable}
                onOpenEnum={openEnum}
                isEnum={(type) => schema.enums.some((e) => e.name === type)}
              />
            ) : selectedEnum ? (
              <EnumDetail value={selectedEnum} tables={schema.tables} onOpenTable={openTable} />
            ) : (
              <Overview
                tables={tables}
                sort={view.sort as OverviewSort}
                onSort={(sort) => setUrl({ sort })}
                onOpen={(t) => openTable(t)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingBrowser() {
  return (
    <div className="grid items-start gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3 shadow-sm">
        <Skeleton className="h-9 w-full" />
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 shadow-sm">
        <span className="flex items-center gap-2 text-sm text-muted">
          <Database className="size-4" /> Reading the schema…
        </span>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </div>
  );
}
