import { AQI_CATEGORIES, HOURS_PER_DAY } from './constants';
import { formatHour } from './aqi';

/**
 * Pure geometry for the dependency-free SVG forecast chart.
 */

export const CHART_DIMENSIONS = {
  width: 800,
  height: 160,
  padding: { top: 16, right: 16, bottom: 32, left: 48 },
} as const;

const INNER_WIDTH =
  CHART_DIMENSIONS.width - CHART_DIMENSIONS.padding.left - CHART_DIMENSIONS.padding.right;
const INNER_HEIGHT =
  CHART_DIMENSIONS.height - CHART_DIMENSIONS.padding.top - CHART_DIMENSIONS.padding.bottom;

/** Y-axis always shows at least up to "Very Unhealthy" so small values are not exaggerated. */
const MIN_SCALE_AQI = 300;
const GRID_LINE_VALUES = [50, 100, 150, 200] as const;
const TICK_INTERVAL_HOURS = 6;
/** Hex alpha suffix for the translucent category bands. */
const BAND_ALPHA = '22';

type Series = ReadonlyArray<number | null>;

/** Horizontal band coloured by AQI category. */
export interface ChartBand {
  key: number;
  y: number;
  height: number;
  fill: string;
}

/** Everything the chart component needs to draw. */
export interface ChartGeometry {
  linePath: string;
  areaPath: string;
  bands: ChartBand[];
  gridLines: Array<{ value: number; y: number }>;
  ticks: Array<{ index: number; x: number; label: string }>;
  xFor: (index: number) => number;
  plotTop: number;
  plotBottom: number;
  plotLeft: number;
  plotRight: number;
}

/** Minimum and maximum of the non-null values, or null for an empty series. */
export function getSeriesRange(values: Series): { min: number; max: number } | null {
  const present = values.filter((v): v is number => v != null);
  if (present.length === 0) return null;
  return { min: Math.min(...present), max: Math.max(...present) };
}

function buildLinePath(values: Series, xFor: (i: number) => number, yFor: (v: number) => number) {
  let path = '';
  let penDown = false;
  values.forEach((value, index) => {
    if (value == null) {
      penDown = false;
      return;
    }
    path += `${penDown ? 'L' : 'M'} ${xFor(index)} ${yFor(value)} `;
    penDown = true;
  });
  return path.trim();
}

function tickLabel(index: number): string {
  return index === HOURS_PER_DAY ? 'Tomorrow' : formatHour(index);
}

/**
 * Computes paths, bands, grid lines and tick labels for an hourly AQI series.
 * Gaps (null values) break the line rather than being interpolated.
 */
export function buildChartGeometry(values: Series): ChartGeometry {
  const { padding } = CHART_DIMENSIONS;
  const plotTop = padding.top;
  const plotBottom = padding.top + INNER_HEIGHT;
  const plotLeft = padding.left;
  const plotRight = padding.left + INNER_WIDTH;

  const range = getSeriesRange(values);
  const maxAqi = Math.max(MIN_SCALE_AQI, range?.max ?? 0);
  const lastIndex = Math.max(1, values.length - 1);

  const xFor = (index: number) => plotLeft + (index / lastIndex) * INNER_WIDTH;
  const yFor = (value: number) => plotBottom - (value / maxAqi) * INNER_HEIGHT;

  const linePath = buildLinePath(values, xFor, yFor);
  const firstIndex = values.findIndex(v => v != null);
  const finalIndex = values.length - 1 - [...values].reverse().findIndex(v => v != null);
  const areaPath = linePath
    ? `${linePath} L ${xFor(finalIndex)} ${plotBottom} L ${xFor(firstIndex)} ${plotBottom} Z`
    : '';

  const bands = AQI_CATEGORIES.filter(c => c.min < maxAqi).map(c => {
    const top = yFor(Math.min(c.max, maxAqi));
    return { key: c.min, y: top, height: yFor(c.min) - top, fill: `${c.color}${BAND_ALPHA}` };
  });

  const ticks: ChartGeometry['ticks'] = [];
  for (let index = 0; index < values.length; index += TICK_INTERVAL_HOURS) {
    ticks.push({ index, x: xFor(index), label: tickLabel(index) });
  }

  return {
    linePath,
    areaPath,
    bands,
    gridLines: GRID_LINE_VALUES.map(value => ({ value, y: yFor(value) })),
    ticks,
    xFor,
    plotTop,
    plotBottom,
    plotLeft,
    plotRight,
  };
}
