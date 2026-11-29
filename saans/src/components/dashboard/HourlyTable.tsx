import { formatDayLabel, formatHour, getAqiCategory } from '@/lib/aqi';
import { HOURS_PER_DAY } from '@/lib/constants';

interface HourlyTableProps {
  values: ReadonlyArray<number | null>;
}

/** Accessible tabular alternative to the forecast chart. */
export function HourlyTable({ values }: HourlyTableProps) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Hourly AQI forecast for today and tomorrow</caption>
      <thead>
        <tr>
          {['Time', 'AQI', 'Category'].map(heading => (
            <th
              key={heading}
              scope="col"
              className="py-2 pr-4 text-left font-medium text-[var(--color-muted)]"
            >
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {values.map((value, index) => {
          const category = value == null ? null : getAqiCategory(value);
          return (
            <tr key={index} className="border-t border-[var(--color-border)]">
              <th scope="row" className="py-1.5 pr-4 text-left font-normal tabular-nums">
                {formatDayLabel(Math.floor(index / HOURS_PER_DAY))}, {formatHour(index)}
              </th>
              <td className="py-1.5 pr-4 font-semibold tabular-nums">{value ?? '—'}</td>
              <td className="py-1.5">
                {category ? (
                  <span
                    className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{ backgroundColor: category.color, color: category.textColor }}
                  >
                    {category.label}
                  </span>
                ) : (
                  '—'
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
