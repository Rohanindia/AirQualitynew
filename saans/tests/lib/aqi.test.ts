import { describe, expect, it } from 'vitest';
import {
  findBestWindow,
  findCurrentHourIndex,
  findWorstWindow,
  formatDayLabel,
  formatHour,
  formatWindowLabel,
  getAdvisory,
  getAqiCategory,
  getAqiCategoryIndex,
  getDominantPollutant,
  resolveCurrentAqi,
} from '@/lib/aqi';
import { makeAqiData, makeHourlyTimes } from '../helpers/fixtures';

describe('getAqiCategory', () => {
  it.each([
    [0, 'Good'],
    [50, 'Good'],
    [51, 'Moderate'],
    [100, 'Moderate'],
    [101, 'Unhealthy for Sensitive Groups'],
    [150, 'Unhealthy for Sensitive Groups'],
    [151, 'Unhealthy'],
    [200, 'Unhealthy'],
    [201, 'Very Unhealthy'],
    [300, 'Very Unhealthy'],
    [301, 'Hazardous'],
    [500, 'Hazardous'],
    [999, 'Hazardous'],
    [-10, 'Good'],
    [50.4, 'Good'],
    [50.6, 'Moderate'],
  ])('maps %s to %s', (aqi, label) => {
    expect(getAqiCategory(aqi).label).toBe(label);
  });

  it('returns the category index on the scale', () => {
    expect(getAqiCategoryIndex(10)).toBe(0);
    expect(getAqiCategoryIndex(450)).toBe(5);
  });
});

describe('findBestWindow / findWorstWindow', () => {
  it('returns null for empty or all-null data', () => {
    expect(findBestWindow([])).toBeNull();
    expect(findBestWindow(new Array(24).fill(null))).toBeNull();
    expect(findWorstWindow([])).toBeNull();
  });

  it('finds the cleanest two-hour daytime window', () => {
    const hourly = new Array(24).fill(150);
    hourly[14] = 50;
    hourly[15] = 60;
    expect(findBestWindow(hourly)).toEqual({
      startIndex: 14,
      startHour: 14,
      dayOffset: 0,
      avgAqi: 55,
    });
  });

  it('ignores night-time hours', () => {
    const hourly = new Array(24).fill(200);
    hourly[2] = 10;
    hourly[3] = 10;
    hourly[8] = 80;
    hourly[9] = 90;
    expect(findBestWindow(hourly)?.startHour).toBe(8);
  });

  it('skips windows with missing data', () => {
    const hourly: (number | null)[] = new Array(24).fill(null);
    hourly[10] = 100;
    hourly[11] = 120;
    expect(findBestWindow(hourly)).toMatchObject({ startHour: 10, avgAqi: 110 });
  });

  it('ignores an incomplete window at the end of the series', () => {
    const hourly = new Array(19).fill(100);
    hourly[18] = 1;
    expect(findBestWindow(hourly)?.startHour).not.toBe(18);
  });

  it('keeps the first window when means tie', () => {
    expect(findBestWindow(new Array(24).fill(70))?.startHour).toBe(6);
    expect(findWorstWindow(new Array(24).fill(70))?.startHour).toBe(6);
  });

  it('finds the most polluted window', () => {
    const hourly = new Array(24).fill(50);
    hourly[12] = 300;
    hourly[13] = 280;
    expect(findWorstWindow(hourly)).toMatchObject({ startHour: 12, avgAqi: 290 });
  });

  it('searches forward from the current hour into tomorrow', () => {
    const hourly = new Array(48).fill(150);
    hourly[8] = 10; // today, already in the past
    hourly[9] = 10;
    hourly[31] = 40; // tomorrow 7 AM
    hourly[32] = 40;
    const window = findBestWindow(hourly, { fromIndex: 20 });
    expect(window).toEqual({ startIndex: 31, startHour: 7, dayOffset: 1, avgAqi: 40 });
  });

  it('clamps a negative start index', () => {
    expect(
      findBestWindow(new Array(24).fill(10), { fromIndex: -5, horizonHours: 12 })?.startHour,
    ).toBe(6);
  });
});

describe('findCurrentHourIndex', () => {
  const times = makeHourlyTimes();

  it('matches the hour containing the current time', () => {
    expect(findCurrentHourIndex(times, '2026-01-01T13:15')).toBe(13);
    expect(findCurrentHourIndex(times, '2026-01-02T05:45')).toBe(29);
  });

  it('falls back to 0 when the hour is not in the series', () => {
    expect(findCurrentHourIndex(times, '2030-06-01T10:00')).toBe(0);
  });
});

describe('resolveCurrentAqi', () => {
  it('prefers the current reading', () => {
    expect(resolveCurrentAqi(makeAqiData(123))).toBe(123);
  });

  it('falls back to this hour in the forecast', () => {
    const data = makeAqiData(null);
    data.hourly.us_aqi[13] = 77;
    expect(resolveCurrentAqi(data)).toBe(77);
  });

  it('falls back to 0 when nothing is available', () => {
    const data = makeAqiData(null);
    data.hourly.us_aqi = [];
    expect(resolveCurrentAqi(data)).toBe(0);
  });
});

describe('getAdvisory', () => {
  it('is positive for Good air', () => expect(getAdvisory(25, false)).toContain('good'));
  it('is stricter for sensitive households at Moderate', () => {
    expect(getAdvisory(75, true)).not.toBe(getAdvisory(75, false));
  });
  it('is stricter for sensitive households at USG', () => {
    expect(getAdvisory(120, true)).toContain('Sensitive groups should avoid');
  });
  it('uses the general advisory when no sensitive variant exists', () => {
    expect(getAdvisory(175, true)).toBe(getAdvisory(175, false));
  });
  it('recommends N95 when Unhealthy', () => expect(getAdvisory(175, false)).toContain('N95'));
  it('recommends staying indoors when Hazardous', () =>
    expect(getAdvisory(400, false)).toContain('indoors'));
});

describe('formatting', () => {
  it.each([
    [0, '12 AM'],
    [6, '6 AM'],
    [12, '12 PM'],
    [18, '6 PM'],
    [24, '12 AM'],
    [31, '7 AM'],
  ])('formatHour(%s) = %s', (hour, text) => expect(formatHour(hour)).toBe(text));

  it('labels days', () => {
    expect(formatDayLabel(0)).toBe('Today');
    expect(formatDayLabel(1)).toBe('Tomorrow');
  });

  it('labels a window', () => {
    expect(formatWindowLabel({ startIndex: 31, startHour: 7, dayOffset: 1, avgAqi: 40 })).toBe(
      'Tomorrow, 7 AM – 9 AM',
    );
  });
});

describe('getDominantPollutant', () => {
  it('returns the highest sub-index', () => {
    expect(getDominantPollutant({ us_aqi_pm2_5: 180, us_aqi_pm10: 50, us_aqi_o3: 30 })).toBe(
      'PM2.5',
    );
    expect(getDominantPollutant({ us_aqi_pm2_5: 50, us_aqi_o3: 150 })).toBe('Ozone (O₃)');
  });

  it('ignores missing values and falls back to PM2.5', () => {
    expect(getDominantPollutant({ us_aqi_no2: null })).toBe('PM2.5');
    expect(getDominantPollutant({})).toBe('PM2.5');
  });
});
