'use client';

import { Clock, Download, Eraser, Play, Rows3, SquareTerminal, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Cell, RowPanel, downloadCsv } from '@/components/database/cell';
import { Badge, Button, EmptyState, ErrorNote, Skeleton, useToast } from '@/components/ui';
import { adminApi } from '@/lib/api';
import type { SqlResult, SqlStatus } from '@/lib/types';

const HISTORY_KEY = 'hg.sqlConsole.history';
const HISTORY_MAX = 20;

const SAMPLES: Array<{ label: string; sql: string }> = [
  {
    label: 'Largest tables',
    sql: `SELECT relname AS "table",
       n_live_tup AS rows,
       pg_size_pretty(pg_total_relation_size(relid)) AS size
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 20`,
  },
  {
    label: 'Products by shops',
    sql: `SELECT p.name, p.verification, count(i.id) AS shops
FROM products p
LEFT JOIN inventory i ON i."productId" = p.id
GROUP BY p.id
ORDER BY shops DESC
LIMIT 50`,
  },
  {
    label: 'Bills per day',
    sql: `SELECT date_trunc('day', "createdAt")::date AS day,
       count(*) AS bills,
       sum(total) AS total
FROM bills
GROUP BY 1
ORDER BY 1 DESC
LIMIT 30`,
  },
  {
    label: 'Explain a query',
    sql: `EXPLAIN SELECT * FROM products WHERE name ILIKE '%rice%'`,
  },
];

const HEAD = 'sticky top-0 z-10 border-b border-line bg-ground/90 px-3 py-2 backdrop-blur';

function readHistory(): string[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeHistory(items: string[]) {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    // History is a convenience; a blocked storage just means none.
  }
}

/**
 * Raw read-only SQL. The API runs it as a SELECT-only database role, so what this page
 * cannot do is decided by Postgres, not by this UI.
 */
export function SqlConsole() {
  const toast = useToast();
  const [status, setStatus] = useState<SqlStatus | null>(null);
  const [sql, setSql] = useState(SAMPLES[0]?.sql ?? '');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SqlResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [openRow, setOpenRow] = useState<number | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let cancelled = false;
    adminApi
      .sqlStatus()
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setStatus({ enabled: false, reason: err instanceof Error ? err.message : 'Unavailable' });
        }
      });
    // Read after mount: localStorage does not exist during server rendering.
    const t = setTimeout(() => setHistory(readHistory()), 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  const run = async () => {
    const text = sql.trim();
    if (!text || running) return;
    setRunning(true);
    setError(null);
    try {
      setOpenRow(null);
      setResult(await adminApi.runSql(text));
      const next = [text, ...history.filter((h) => h !== text)].slice(0, HISTORY_MAX);
      setHistory(next);
      writeHistory(next);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Query failed');
    } finally {
      setRunning(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void run();
      return;
    }
    // Tab indents instead of leaving the editor.
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const { selectionStart: s, selectionEnd: end } = el;
      const next = `${sql.slice(0, s)}  ${sql.slice(end)}`;
      setSql(next);
      requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
    }
  };

  const exportCsv = () => {
    if (!result) return;
    downloadCsv(
      'query.csv',
      result.columns.map((c) => c.name),
      result.rows,
    );
    toast.success(`Exported ${result.rows.length.toLocaleString('en-IN')} rows.`);
  };

  if (!status) {
    return (
      <div className="flex flex-col gap-3 p-5" aria-label="Loading SQL console">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-8 w-40" />
      </div>
    );
  }

  if (!status.enabled) {
    return (
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-ground p-1.5 text-muted">
            <SquareTerminal className="size-4" />
          </span>
          <h2 className="text-lg font-bold text-ink">SQL console is off</h2>
        </div>
        <ErrorNote message={status.reason} />
        <div className="rounded-lg border border-line bg-ground p-4 text-sm text-ink">
          <p className="font-semibold">To turn it on, on the database:</p>
          <pre className="mt-2 overflow-x-auto rounded-md border border-line bg-surface p-3 font-mono text-xs">
            {`ALTER ROLE hg_sql_readonly LOGIN PASSWORD '<a long random password>';`}
          </pre>
          <p className="mt-3 font-semibold">and on the API, then restart it:</p>
          <pre className="mt-2 overflow-x-auto rounded-md border border-line bg-surface p-3 font-mono text-xs">
            {`ADMIN_READONLY_DATABASE_URL=postgresql://hg_sql_readonly:<password>@<host>:5432/<db>?schema=public`}
          </pre>
          <p className="mt-3 text-muted">
            The role is created by a migration and can only read. Never point this URL at a
            privileged user — the API refuses to run on one.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Editor */}
      <div className="flex flex-col gap-3 border-b border-line p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold tracking-wide text-muted uppercase">Samples</span>
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                setSql(s.sql);
                editor.current?.focus();
              }}
              className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand-deep">
              {s.label}
            </button>
          ))}
          {history.length > 0 ? (
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) setSql(e.target.value);
              }}
              className="ml-auto h-8 max-w-[16rem] rounded-lg border border-line bg-surface px-2 text-xs font-semibold text-ink outline-none focus:border-brand"
              aria-label="Recent queries">
              <option value="">Recent queries…</option>
              {history.map((h, i) => (
                <option key={i} value={h}>
                  {h.replace(/\s+/g, ' ').slice(0, 70)}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <textarea
          ref={editor}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          rows={9}
          className="w-full resize-y rounded-lg border border-ink bg-ink p-4 font-mono text-[13px] leading-relaxed text-brand-tint caret-accent outline-none selection:bg-brand/60 focus:ring-2 focus:ring-brand/40"
          aria-label="SQL"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <Badge label="Read-only" tone="ok" dot />
            One statement · 5 s limit · first 500 rows ·
            <span className="inline-flex items-center gap-1">
              <Kbd>Ctrl</Kbd>/<Kbd>⌘</Kbd>+<Kbd>Enter</Kbd> runs it
            </span>
          </p>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={!sql}
              onClick={() => {
                setSql('');
                editor.current?.focus();
              }}>
              <Eraser />
              Clear
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!result || result.rows.length === 0}
              onClick={exportCsv}>
              <Download />
              CSV
            </Button>
            <Button size="sm" onClick={() => void run()} loading={running} disabled={!sql.trim()}>
              {running ? null : <Play />}
              Run
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex flex-col gap-1 px-5 pt-4">
          <p className="text-xs font-bold tracking-wide text-danger uppercase">Query failed</p>
          <ErrorNote message={error} />
        </div>
      ) : null}

      {result ? (
        <>
          <div className="flex flex-wrap items-center gap-4 border-b border-line bg-ground/40 px-5 py-2.5 text-xs text-muted">
            <span className="tnum inline-flex items-center gap-1.5 font-semibold text-ink">
              <Rows3 className="size-3.5 text-muted" />
              {result.rowCount.toLocaleString('en-IN')} row{result.rowCount === 1 ? '' : 's'}
            </span>
            <span className="tnum inline-flex items-center gap-1.5">
              <Clock className="size-3.5" />
              {result.durationMs} ms
            </span>
            {result.truncated ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/40 bg-accent-tint px-2 py-0.5 font-semibold text-accent-deep">
                <TriangleAlert className="size-3.5" />
                Showing the first {result.maxRows} — add a LIMIT or narrow the query
              </span>
            ) : null}
          </div>
          <div className="max-h-[60vh] overflow-auto">
            {result.columns.length === 0 || result.rows.length === 0 ? (
              <EmptyState icon={<Rows3 />} title="The query returned no rows" />
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className={`${HEAD} border-r text-right text-[11px] font-bold text-muted`}>
                      #
                    </th>
                    {result.columns.map((c, j) => (
                      <th
                        key={j}
                        scope="col"
                        className={`${HEAD} text-left font-mono text-xs font-bold whitespace-nowrap text-ink`}>
                        {c.name}
                        <span className="block font-sans text-[10px] font-normal text-muted">
                          {c.type}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((row, i) => (
                    <tr
                      key={i}
                      onClick={() => setOpenRow(i)}
                      className="cursor-pointer transition-colors hover:bg-brand-tint/40">
                      <td className="tnum border-r border-b border-line bg-ground/40 px-3 py-1.5 text-right text-[11px] text-muted">
                        {i + 1}
                      </td>
                      {result.columns.map((c, j) => (
                        <td key={j} className="max-w-[24rem] border-b border-line px-3 py-1.5">
                          {c.name === 'QUERY PLAN' ? (
                            <span className="font-mono text-xs whitespace-pre text-ink">
                              {String(row[j])}
                            </span>
                          ) : (
                            <Cell value={row[j]} type={c.type} />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : !error ? (
        <EmptyState
          icon={<SquareTerminal />}
          title="Run a query to see results"
          description="Pick a sample above or write your own SELECT. Secret columns cannot be read from here either."
        />
      ) : null}

      {openRow !== null && result?.rows[openRow] ? (
        <RowPanel
          entries={result.columns.map((c, j) => [c.name, result.rows[openRow]![j]])}
          onClose={() => setOpenRow(null)}
        />
      ) : null}
    </div>
  );
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded border border-line bg-surface px-1.5 font-sans text-[11px] font-semibold text-ink">
      {children}
    </kbd>
  );
}
