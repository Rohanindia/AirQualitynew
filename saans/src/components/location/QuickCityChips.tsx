import { QUICK_CITIES } from '@/lib/constants';
import type { SelectedLocation } from './types';

interface QuickCityChipsProps {
  selectedName: string;
  onPick: (location: SelectedLocation) => void;
}

/** Toggle buttons for frequently polluted cities. */
export function QuickCityChips({ selectedName, onPick }: QuickCityChipsProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Quick city selection">
      {QUICK_CITIES.map(city => {
        const isActive = selectedName === city.name;
        return (
          <button
            key={city.name}
            type="button"
            aria-pressed={isActive}
            onClick={() => onPick({ name: city.name, lat: city.lat, lon: city.lon })}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-sm'
                : 'border-[var(--color-border)] bg-[var(--color-background)] hover:border-[var(--color-primary)] hover:bg-[var(--color-border)]'
            }`}
          >
            {city.name}
          </button>
        );
      })}
    </div>
  );
}
