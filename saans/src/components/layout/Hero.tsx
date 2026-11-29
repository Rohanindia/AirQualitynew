/** Introductory banner and page title. */
export function Hero() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--color-border)] bg-gradient-to-b from-blue-500/10 via-[var(--color-card)] to-[var(--color-card)] px-6 py-8 text-center shadow-sm">
      <div className="mx-auto max-w-2xl space-y-3">
        <p className="inline-flex items-center rounded-full border border-blue-600/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-[var(--color-link)]">
          Real-Time AQI &amp; Personalized Guidance
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Breathe smarter this winter
        </h1>
        <p className="mx-auto max-w-xl text-sm text-[var(--color-muted)] sm:text-base">
          Get a personalized air quality action plan for your family — low-emission routines, indoor
          air hacks, and sustainable alternatives based on real-time data.
        </p>
      </div>
    </div>
  );
}
