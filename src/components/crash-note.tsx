'use client';

import { useEffect, useState } from 'react';

import { captureError } from '@/lib/observability';

import { Button } from './ui/button';

/** What a page shows when its own code broke. Reported once, with the code to look it up by. */
export function CrashNote({ error, retry }: { error: unknown; retry: () => void }) {
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    // Reporting is the side effect; the code it returns cannot be known while rendering.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCode(captureError(error));
  }, [error]);

  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <h1 className="text-lg font-bold text-ink">This page broke</h1>
      <p className="max-w-sm text-sm text-muted">
        A bug in the panel, not something you entered. Nothing you had saved is lost.
      </p>
      {code ? <p className="font-mono text-xs text-muted">Error code: {code}</p> : null}
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
