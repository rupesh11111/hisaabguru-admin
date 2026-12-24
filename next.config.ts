import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';

/** The API this build talks to, the one non-https origin a dev build may need (a LAN IP). */
function apiOrigin(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000').origin;
  } catch {
    return '';
  }
}

/**
 * Security headers on every page. The admin reads every shop's data, so no other site may
 * frame it (clickjacking) and nothing outside this origin may run script here.
 * - script: Next's own inline bootstrap needs 'unsafe-inline' (no nonce without a proxy);
 *   dev also needs 'unsafe-eval' for fast refresh.
 * - img: product photos come from any https CDN (Open*Facts, Cloudinary, upstream links).
 * - connect: the API, Open*Facts lookups (https), and dev's websocket.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' https: ${apiOrigin()}${isDev ? ' ws: http://localhost:*' : ''}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: CSP },
  // Older browsers that ignore frame-ancestors.
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // A USB scanner types like a keyboard; the admin needs no camera, microphone or location.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(isDev
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // `next dev` answers 403 for its own scripts on any host but localhost, so the page
  // opened at 127.0.0.1 span forever. Dev only; `next start` ignores it.
  allowedDevOrigins: ['127.0.0.1'],
  // Emits .next/standalone with a self-contained server.js + only the traced
  // node_modules. Without it the Docker runtime stage would have to carry the
  // full dependency tree just to run `next start`.
  output: 'standalone',
  images: {
    // Product photos come straight from the Open*Facts CDNs. The exact host varies
    // per record (images./static./world.), so the family is allow-listed rather than
    // each one. Nothing else may be proxied.
    remotePatterns: [
      { protocol: 'https', hostname: '**.openfoodfacts.org' },
      { protocol: 'https', hostname: '**.openbeautyfacts.org' },
      { protocol: 'https', hostname: '**.openproductsfacts.org' },
    ],
  },
  // The admin talks to the NestJS API directly from the browser; nothing is proxied,
  // so the API's CORS_ORIGINS must list this app's origin.
  env: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  },
  async headers() {
    return [{ source: '/:path*', headers: SECURITY_HEADERS }];
  },
};

/**
 * Source maps turn a report's `a.js:1:48213` into a file and line. Made only when there is a
 * token to upload them with, and deleted from the build after: served, they are our source.
 * Everything else the wrapper can do (tracing, wrapping pages) is off: errors only.
 */
const canUpload = Boolean(process.env.SENTRY_AUTH_TOKEN);

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  telemetry: false,
  sourcemaps: { disable: !canUpload, deleteSourcemapsAfterUpload: true },
  // By default only page files are uploaded, not the shared ones where lib/ ends up.
  widenClientFileUpload: true,
  release: { create: canUpload },
  buildTimeInstrumentation: false,
  autoInstrument: false,
  routeManifestInjection: false,
  suppressOnRouterTransitionStartWarning: true,
  webpack: {
    autoInstrumentServerFunctions: false,
    autoInstrumentMiddleware: false,
    autoInstrumentAppDirectory: false,
    treeshake: { removeDebugLogging: true, removeTracing: true },
  },
  // A failed upload costs readable line numbers, not the deploy.
  errorHandler: (err) => console.warn('Sentry source maps:', err.message),
});
