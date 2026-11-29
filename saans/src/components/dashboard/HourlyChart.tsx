'use client';

import { useMemo, useState } from 'react';
import { formatHour } from '@/lib/aqi';
import { buildChartGeometry, CHART_DIMENSIONS, getSeriesRange } from '@/lib/chart';
import { FORECAST_HOURS } from '@/lib/constants';
import { HourlyTable } from './HourlyTable';

interface HourlyChartProps {
  hourlyAqi: ReadonlyArray<number | null>;
  /** Series index of the current hour, used for the "Now" marker. */
  currentIndex: number;
}

const HEADING_ID = 'forecast-heading';
const VIEW_ID = 'forecast-view';
const CHART_TITLE_ID = 'forecast-chart-title';
const AXIS_TEXT = { fontSize: 10, fill: 'var(--color-muted)' } as const;

function describeSeries(values: ReadonlyArray<number | null>): string {
  const range = getSeriesRange(values);
  return range
    ? `48-hour AQI forecast line chart. Values range from ${range.min} to ${range.max}.`
    : '48-hour AQI forecast chart. No forecast data available.';
}

/**
 * 48-hour AQI forecast as an inline SVG line chart (no chart library), with a
 * toggle to an equivalent data table for screen-reader and keyboard users.
 */
export default function HourlyChart({ hourlyAqi, currentIndex }: HourlyChartProps) {
  const [showTable, setShowTable] = useState(false);
  const values = useMemo(() => hourlyAqi.slice(0, FORECAST_HOURS), [hourlyAqi]);
  const chart = useMemo(() => buildChartGeometry(values), [values]);
  const nowX = chart.xFor(currentIndex);
  const { width, height } = CHART_DIMENSIONS;

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={HEADING_ID} className="text-base font-semibold">
          48-Hour AQI Forecast
        </h2>
        <button
          type="button"
          onClick={() => setShowTable(t => !t)}
          aria-controls={VIEW_ID}
          aria-expanded={showTable}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--color-link)] hover:bg-[var(--color-border)]"
        >
          {showTable ? 'Show chart' : 'Show data table'}
        </button>
      </div>

      <div id={VIEW_ID} className="mt-3 overflow-x-auto">
        {showTable ? (
          <HourlyTable values={values} />
        ) : (
          <svg
            width="100%"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-labelledby={CHART_TITLE_ID}
            className="min-w-[320px]"
          >
            {/* SVG <title> for screen readers that prefer it over aria-labelledby */}
            <title id={CHART_TITLE_ID}>{describeSeries(values)}</title>
            {chart.bands.map(band => (
              <rect
                key={band.key}
                x={chart.plotLeft}
                y={band.y}
                width={chart.plotRight - chart.plotLeft}
                height={band.height}
                fill={band.fill}
              />
            ))}
            {chart.gridLines.map(line => (
              <g key={line.value}>
                <line
                  x1={chart.plotLeft}
                  x2={chart.plotRight}
                  y1={line.y}
                  y2={line.y}
                  stroke="var(--color-border-strong)"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
                <text x={chart.plotLeft - 6} y={line.y + 4} textAnchor="end" {...AXIS_TEXT}>
                  {line.value}
                </text>
              </g>
            ))}
            {chart.areaPath && (
              <path d={chart.areaPath} fill="var(--color-primary)" opacity="0.15" />
            )}
            {chart.linePath && (
              <path
                d={chart.linePath}
                fill="none"
                stroke="var(--color-chart-line)"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            <line
              x1={nowX}
              x2={nowX}
              y1={chart.plotTop}
              y2={chart.plotBottom}
              stroke="var(--color-foreground)"
              strokeWidth="1.5"
              strokeDasharray="2,3"
            />
            <text x={nowX + 4} y={chart.plotTop + 10} {...AXIS_TEXT} fill="var(--color-foreground)">
              Now ({formatHour(currentIndex)})
            </text>
            {chart.ticks.map(tick => (
              <text key={tick.index} x={tick.x} y={height - 4} textAnchor="middle" {...AXIS_TEXT}>
                {tick.label}
              </text>
            ))}
            <text
              x={12}
              y={(chart.plotTop + chart.plotBottom) / 2}
              textAnchor="middle"
              transform={`rotate(-90, 12, ${(chart.plotTop + chart.plotBottom) / 2})`}
              {...AXIS_TEXT}
            >
              AQI
            </text>
          </svg>
        )}
      </div>
    </section>
  );
}
