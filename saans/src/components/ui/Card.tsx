import type { ReactNode } from 'react';

interface CardProps {
  /** ID of the element that names this region (usually its heading). */
  labelledBy: string;
  children: ReactNode;
  className?: string;
}

/** Bordered surface rendered as a labelled `<section>` landmark. */
export function Card({ labelledBy, children, className = '' }: CardProps) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={`rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}

interface StepCardProps {
  step: number;
  title: string;
  description?: string;
  children: ReactNode;
}

/** Numbered step of the main flow ("1 Choose your location"). */
export function StepCard({ step, title, description, children }: StepCardProps) {
  const headingId = `step${step}-heading`;
  return (
    <Card labelledBy={headingId}>
      <h2 id={headingId} className="mb-4 flex items-center gap-2.5 text-lg font-semibold">
        <span
          aria-hidden="true"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-[var(--color-primary-foreground)]"
        >
          {step}
        </span>
        <span>
          <span className="sr-only">Step {step}: </span>
          {title}
        </span>
      </h2>
      {description && (
        <p className="-mt-2.5 mb-5 text-sm text-[var(--color-muted)]">{description}</p>
      )}
      {children}
    </Card>
  );
}
