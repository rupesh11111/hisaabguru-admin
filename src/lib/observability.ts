import * as Sentry from '@sentry/nextjs';

import { scrubText } from './scrub';

/**
 * The one file that knows the error service. Off until NEXT_PUBLIC_SENTRY_DSN is set in the
 * build, which it is not on a dev machine.
 *
 * This panel shows every shop's people and money, so a report carries what broke and the
 * admin's account id: never a phone number, a page's contents or what was typed.
 */
const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();

/** An allowlist: the other defaults record clicks, console lines, requests and sessions. */
const INTEGRATIONS = [
  'EventFilters',
  'FunctionToString',
  'BrowserApiErrors',
  'GlobalHandlers',
  'LinkedErrors',
  'Dedupe',
  'NextjsClientStackFrameNormalization',
];

/** One broken page reopened all day is one problem; the month's limit is shared by four apps. */
const MAX_PER_ERROR = 3;
const MAX_PER_LOAD = 20;
const seen = new Map<string, number>();
let total = 0;

function withinBudget(key: string): boolean {
  const count = seen.get(key) ?? 0;
  if (count >= MAX_PER_ERROR || total >= MAX_PER_LOAD) return false;
  seen.set(key, count + 1);
  total += 1;
  return true;
}

/** The last word on every event. */
function clean(event: Sentry.ErrorEvent): Sentry.ErrorEvent | null {
  const last = event.exception?.values?.at(-1);
  if (!withinBudget(`${last?.type}:${last?.value ?? event.message}`)) return null;
  delete event.request;
  delete event.breadcrumbs;
  event.user = event.user?.id ? { id: event.user.id } : undefined;
  // The path only: a list page keeps its search, a name or a phone, in the query.
  event.tags = { ...event.tags, page: window.location.pathname };
  if (event.message) event.message = scrubText(event.message);
  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = scrubText(ex.value);
  }
  return event;
}

/** Called once, from `instrumentation-client.ts`, before the page's own code runs. */
export function startErrorReporting(): void {
  if (!DSN) return;
  Sentry.init({
    dsn: DSN,
    environment: process.env.NODE_ENV,
    // Or Sentry stores the IP address each report came from. Its projects also drop it.
    dataCollection: { userInfo: false },
    integrations: (defaults) => defaults.filter((i) => INTEGRATIONS.includes(i.name)),
    beforeSend: clean,
  });
}

/** No 0/O or 1/I/L, like the API's own codes. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function newErrorCode(): string {
  let code = '';
  for (let i = 0; i < 8; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return code;
}

/** Reports it and returns the code to show, or null when nothing was sent. */
export function captureError(err: unknown): string | null {
  if (!Sentry.isInitialized()) return null;
  const code = newErrorCode();
  Sentry.withScope((scope) => {
    scope.setTag('error_code', code);
    Sentry.captureException(err);
  });
  return code;
}

/**
 * An answer our API did not write: a proxy's error page, or text where JSON was due. The API
 * reports its own errors, so those are not sent again from here.
 */
export function captureBadAnswer(method: string, path: string, status: number): string | null {
  return captureError(new Error(`Bad answer ${status} from ${method} ${path.split('?')[0]}`));
}

/** The account id and nothing else. */
export function identifyUser(id: string | null): void {
  Sentry.setUser(id ? { id } : null);
}
