import { formatWindowLabel, type AqiWindow } from '@/lib/aqi';

interface WindowCardProps {
  window: AqiWindow;
  tone: 'best' | 'worst';
}

const TONES = {
  best: {
    title: 'Best time to air out / exercise',
    symbol: '✓',
    box: 'border-green-600/30 bg-green-50 dark:bg-green-950/60',
    text: 'text-green-800 dark:text-green-200',
    strong: 'text-green-950 dark:text-green-50',
  },
  worst: {
    title: 'Worst window — stay indoors',
    symbol: '✗',
    box: 'border-red-600/30 bg-red-50 dark:bg-red-950/60',
    text: 'text-red-800 dark:text-red-200',
    strong: 'text-red-950 dark:text-red-50',
  },
} as const;

function WindowCard({ window, tone }: WindowCardProps) {
  const style = TONES[tone];
  return (
    <div className={`rounded-xl border p-3.5 ${style.box}`}>
      <p className={`text-xs font-semibold ${style.text}`}>
        <span aria-hidden="true">{style.symbol} </span>
        {style.title}
      </p>
      <p className={`mt-1 text-sm font-bold ${style.strong}`}>{formatWindowLabel(window)}</p>
      <p className={`text-xs ${style.text}`}>Avg AQI {window.avgAqi}</p>
    </div>
  );
}

interface AqiWindowsProps {
  best: AqiWindow | null;
  worst: AqiWindow | null;
}

/** Upcoming cleanest and most polluted daytime windows. */
export function AqiWindows({ best, worst }: AqiWindowsProps) {
  if (!best && !worst) return null;
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {best && <WindowCard window={best} tone="best" />}
      {worst && <WindowCard window={worst} tone="worst" />}
    </div>
  );
}
