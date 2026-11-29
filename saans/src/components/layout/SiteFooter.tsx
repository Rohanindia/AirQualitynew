const LINK_CLASS = 'underline hover:text-[var(--color-foreground)]';

/** Footer with data attribution and the medical disclaimer. */
export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-border)] px-4 py-6 text-center text-sm text-[var(--color-muted)]">
      <div className="mx-auto max-w-4xl space-y-2">
        <p>
          Air quality data by{' '}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            Open-Meteo.com<span className="sr-only"> (opens in a new tab)</span>
          </a>{' '}
          (CC BY 4.0). Data is modelled (CAMS), not real-time station readings.
        </p>
        <p className="font-medium">
          <span aria-hidden="true">⚕️ </span>
          This tool provides general information only — not medical advice. Consult a healthcare
          professional for health concerns.
        </p>
        <p>
          Built for{' '}
          <a
            href="https://hack2skill.com"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            Hack2skill<span className="sr-only"> (opens in a new tab)</span>
          </a>{' '}
          PromptWars — Challenge 6
        </p>
      </div>
    </footer>
  );
}
