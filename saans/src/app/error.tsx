'use client';

import { useEffect } from 'react';

interface RouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Route-level error boundary. Shows a generic message (internal error text
 * is never displayed) and logs the error digest for debugging.
 */
export default function RouteError({ error, reset }: RouteErrorProps) {
  useEffect(() => {
    console.error('[ui] Unhandled error', error.digest ?? error.name);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center"
    >
      <svg width="64" height="64" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="var(--color-danger)" strokeWidth="2" />
        <path
          d="M12 8v4m0 4h.01"
          stroke="var(--color-danger)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="max-w-md text-[var(--color-muted)]">
        An unexpected error occurred. Please try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-[var(--color-primary)] px-6 py-3 font-medium text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)]"
      >
        Try again
      </button>
    </div>
  );
}
