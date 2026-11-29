import type { ReactNode } from 'react';

interface DisclosureProps {
  summary: string;
  children: ReactNode;
}

/**
 * Native `<details>` disclosure: keyboard- and screen-reader-accessible
 * without any JavaScript state.
 */
export function Disclosure({ summary, children }: DisclosureProps) {
  return (
    <details className="group mt-4 text-xs">
      <summary className="inline-flex cursor-pointer items-center text-[var(--color-link)] underline hover:no-underline">
        {summary}
      </summary>
      <div className="mt-3 space-y-1 rounded-xl bg-[var(--color-background)] p-3 text-[var(--color-muted)]">
        {children}
      </div>
    </details>
  );
}
