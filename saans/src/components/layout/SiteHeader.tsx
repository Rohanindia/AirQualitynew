import Link from 'next/link';

/** Site banner with logo, name and data-source badge. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-background)]/90 px-4 py-3.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 rounded-lg">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 shadow-sm">
            <svg
              width="22"
              height="22"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="text-white"
            >
              <path
                d="M16 5c-2.5 5-7 7.5-7 12.5a7 7 0 0 0 14 0C23 12.5 18.5 10 16 5z"
                fill="currentColor"
                opacity="0.95"
              />
              <path
                d="M16 12c-1.2 2.2-3 3.4-3 5.5a3 3 0 0 0 6 0c0-2.1-1.8-3.3-3-5.5z"
                fill="#1d4ed8"
                opacity="0.7"
              />
            </svg>
          </span>
          <span>
            <span className="block text-lg font-bold leading-tight tracking-tight">Saans</span>
            <span className="block text-xs text-[var(--color-muted)]">
              Urban Air Quality Assistant
            </span>
          </span>
        </Link>
        <span className="hidden items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1 text-xs font-medium text-[var(--color-muted)] sm:inline-flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          Live CAMS Forecast
        </span>
      </div>
    </header>
  );
}
