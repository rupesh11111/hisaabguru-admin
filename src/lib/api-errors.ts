/**
 * Turns a failed API call into a message an admin can act on.
 *
 * Every screen shows `err.message`, so this is the one place that decides what an error
 * says. The message is lines: the first is the headline, the rest are detail (what the
 * server said, what to check, which request it was). `ErrorNote` and the toast render
 * the first line bold and the rest below it.
 */

type Failure = {
  method: string;
  /** Path under the API base, e.g. `/admin/stats`. */
  path: string;
  /** Full URL, shown for network failures where the address itself may be the problem. */
  url: string;
  /** 0 when no response arrived. */
  status: number;
  payload?: unknown;
  /** What the error report is filed under, for a failure on our side. */
  errorCode?: string | null;
  /** The request was sent without a session (sign-in), so a 401 is not "expired". */
  skipAuth?: boolean;
  /** What `fetch` threw, for network failures. */
  cause?: unknown;
};

const HEADLINE: Record<number, string> = {
  400: 'The server rejected this request',
  401: 'Your session has expired — sign in again',
  403: "You don't have permission to do this",
  404: 'Not found — it may have been deleted or moved',
  409: 'Conflict — this clashes with something that already exists',
  413: 'Too large — the server refused the upload',
  422: 'The server could not process this data',
  429: 'Too many requests — wait a moment and try again',
};

const HINT: Record<number, string> = {
  403: 'Your role is missing the permission this action needs. Ask a super admin, or check Roles.',
  404: 'Refresh the page; if it keeps happening the API route may not exist on this server version.',
  409: 'Refresh to see the current state, then try again.',
};

/** The server's own words: `message` may be a string or a list (validation errors). */
function serverMessages(payload: unknown): string[] {
  if (typeof payload === 'string') {
    return payload.trim() ? [payload.trim().slice(0, 300)] : [];
  }
  if (!payload || typeof payload !== 'object') return [];
  const p = payload as { message?: unknown; error?: unknown; code?: unknown };
  const list = Array.isArray(p.message)
    ? p.message.map(String)
    : typeof p.message === 'string'
      ? [p.message]
      : typeof p.error === 'string'
        ? [p.error]
        : [];
  if (typeof p.code === 'string' && list.length) {
    list[list.length - 1] += ` (code ${p.code})`;
  }
  return list;
}

function requestLine(f: Failure): string {
  const status = f.status ? ` · HTTP ${f.status}` : ' · no response';
  return `Request: ${f.method} ${f.path}${status} · ${new Date().toLocaleTimeString()}`;
}

export function describeFailure(f: Failure): string {
  if (f.status === 0) {
    const origin = typeof window === 'undefined' ? 'this panel' : window.location.origin;
    const reason = f.cause instanceof Error ? f.cause.message : '';
    return [
      "Can't reach the API server",
      `No response from ${f.url}${reason ? ` (browser said: ${reason})` : ''}.`,
      'Usually one of these:',
      '• The API is not running, or is restarting after a code change — wait a few seconds and retry.',
      `• The API's CORS_ORIGINS does not include ${origin}, so the browser blocks the call.`,
      '• NEXT_PUBLIC_API_BASE_URL points at the wrong address.',
      requestLine(f),
    ].join('\n');
  }

  const said = serverMessages(f.payload);
  const lines: string[] = [];

  if (f.status < 400) {
    lines.push('The server sent an answer this panel cannot read');
    lines.push('Usually a proxy or a wrong NEXT_PUBLIC_API_BASE_URL answering instead of the API.');
  } else if (f.status === 401 && f.skipAuth) {
    // Sign-in itself: the server's reason ("wrong code") is the headline.
    lines.push(said[0] ?? 'Sign-in failed', ...said.slice(1));
  } else if (f.status >= 500) {
    lines.push(`The server hit an error (HTTP ${f.status})`);
    lines.push(...said.map((m) => `Server said: ${m}`));
    lines.push(
      'This is a bug or an outage on the API side, not something you entered.',
    );
  } else {
    lines.push(HEADLINE[f.status] ?? `Request failed (HTTP ${f.status})`);
    if (said.length > 1) lines.push('Server said:', ...said.map((m) => `• ${m}`));
    else if (said[0]) lines.push(`Server said: ${said[0]}`);
    const hint = HINT[f.status];
    if (hint) lines.push(hint);
  }

  if (f.errorCode) lines.push(`Error code: ${f.errorCode}`);
  lines.push(requestLine(f));
  return lines.join('\n');
}
