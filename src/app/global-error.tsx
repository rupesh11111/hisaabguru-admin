'use client';

import { CrashNote } from '@/components/crash-note';

import './globals.css';

/** Replaces the root layout, so it brings its own page and styles. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <CrashNote {...props} />
      </body>
    </html>
  );
}
