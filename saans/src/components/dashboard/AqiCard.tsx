'use client';

import { useMemo } from 'react';
import {
  findBestWindow,
  findCurrentHourIndex,
  findWorstWindow,
  getAdvisory,
  getAqiCategory,
  getDominantPollutant,
  resolveCurrentAqi,
} from '@/lib/aqi';
import type { AirQualityData } from '@/lib/schemas';
import { AqiWindows } from './AqiWindows';

interface AqiCardProps {
  data: AirQualityData;
  locationName: string;
}

const HEADING_ID = 'aqi-heading';
const UNIT = 'µg/m³';

function formatUpdatedTime(isoTime: string): string {
  const date = new Date(isoTime);
  return Number.isNaN(date.getTime())
    ? isoTime
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatConcentration(value: number | null): string {
  return value == null ? '—' : `${value} ${UNIT}`;
}

/**
 * Current AQI summary: value, category, advisory, pollutant stats and the
 * upcoming best/worst outdoor windows.
 */
export default function AqiCard({ data, locationName }: AqiCardProps) {
  const { current, hourly } = data;
  const aqi = resolveCurrentAqi(data);
  const category = getAqiCategory(aqi);

  const windows = useMemo(() => {
    const options = { fromIndex: findCurrentHourIndex(hourly.time, current.time) };
    return {
      best: findBestWindow(hourly.us_aqi, options),
      worst: findWorstWindow(hourly.us_aqi, options),
    };
  }, [hourly.time, hourly.us_aqi, current.time]);

  const stats = [
    { label: 'PM2.5', value: formatConcentration(current.pm2_5) },
    { label: 'PM10', value: formatConcentration(current.pm10) },
    { label: 'Dominant pollutant', value: getDominantPollutant(current) },
    { label: 'What it means', value: category.description },
  ];

  return (
    <section
      aria-labelledby={HEADING_ID}
      className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm"
      style={{ borderTopWidth: '4px', borderTopColor: category.color }}
    >
      <h2 id={HEADING_ID} className="sr-only">
        Current air quality in {locationName}
      </h2>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl shadow-md"
            style={{ backgroundColor: category.color }}
            aria-hidden="true"
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <path d={category.iconPath} fill={category.textColor} />
            </svg>
          </div>
          <div>
            <p className="flex items-baseline gap-2">
              <span className="text-5xl font-bold tracking-tight tabular-nums">{aqi}</span>
              <span className="text-sm font-medium text-[var(--color-muted)]">US AQI</span>
            </p>
            <p
              className="mt-1.5 inline-block rounded-full px-3 py-0.5 text-xs font-semibold tracking-wide"
              style={{ backgroundColor: category.color, color: category.textColor }}
            >
              {category.label}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-base font-semibold">{locationName}</p>
          <p className="text-sm text-[var(--color-muted)]">
            Updated <time dateTime={current.time}>{formatUpdatedTime(current.time)}</time>
          </p>
          <p className="mt-1 inline-block rounded-md border border-[var(--color-border)] bg-[var(--color-background)] px-2 py-0.5 text-xs text-[var(--color-muted)]">
            Modelled data (CAMS)
          </p>
        </div>
      </div>

      <p
        className="mt-5 rounded-xl px-4 py-3 text-sm leading-relaxed"
        style={{
          backgroundColor: `${category.color}18`,
          borderLeft: `4px solid ${category.color}`,
        }}
      >
        {getAdvisory(aqi, false)}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3.5"
          >
            <dt className="text-xs font-medium text-[var(--color-muted)]">{label}</dt>
            <dd className="mt-1 text-sm font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <AqiWindows best={windows.best} worst={windows.worst} />
    </section>
  );
}
