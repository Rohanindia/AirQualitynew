interface SpinnerProps {
  className?: string;
}

/** Decorative animated spinner (hidden from assistive technology). */
export function Spinner({ className = 'h-5 w-5' }: SpinnerProps) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

/** Spinner with a visible label, announced politely to screen readers. */
export function LoadingStatus({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 py-8 text-[var(--color-muted)]"
    >
      <Spinner />
      <span>{label}</span>
    </div>
  );
}
