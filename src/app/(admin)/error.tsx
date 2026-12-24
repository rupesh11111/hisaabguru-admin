'use client';

import { CrashNote } from '@/components/crash-note';

/** A broken page keeps the sidebar, so the rest of the panel stays in reach. */
export default function AdminError(props: { error: unknown; retry: () => void }) {
  return <CrashNote {...props} />;
}
