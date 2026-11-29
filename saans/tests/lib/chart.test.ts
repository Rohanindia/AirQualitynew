import { describe, expect, it } from 'vitest';
import { buildChartGeometry, CHART_DIMENSIONS, getSeriesRange } from '@/lib/chart';

describe('getSeriesRange', () => {
  it('ignores nulls', () => {
    expect(getSeriesRange([null, 40, 10, null])).toEqual({ min: 10, max: 40 });
    expect(getSeriesRange([null])).toBeNull();
  });
});

describe('buildChartGeometry', () => {
  it('draws nothing for an empty series', () => {
    const chart = buildChartGeometry([]);
    expect(chart.linePath).toBe('');
    expect(chart.areaPath).toBe('');
    expect(chart.ticks).toEqual([]);
  });

  it('breaks the line at gaps and closes the area', () => {
    const chart = buildChartGeometry([100, 120, null, 90, 80]);
    expect(chart.linePath.match(/M/g)).toHaveLength(2);
    expect(chart.areaPath.endsWith('Z')).toBe(true);
  });

  it('maps the first and last index to the plot edges', () => {
    const chart = buildChartGeometry(new Array(48).fill(50));
    expect(chart.xFor(0)).toBe(chart.plotLeft);
    expect(chart.xFor(47)).toBe(chart.plotRight);
    expect(chart.plotRight).toBe(CHART_DIMENSIONS.width - CHART_DIMENSIONS.padding.right);
  });

  it('labels ticks every six hours with a Tomorrow marker', () => {
    const labels = buildChartGeometry(new Array(48).fill(50)).ticks.map(t => t.label);
    expect(labels).toEqual(['12 AM', '6 AM', '12 PM', '6 PM', 'Tomorrow', '6 AM', '12 PM', '6 PM']);
  });

  it('shows the Hazardous band only when values exceed 300', () => {
    expect(buildChartGeometry([100, 200]).bands).toHaveLength(5);
    const hazardous = buildChartGeometry([100, 450]);
    expect(hazardous.bands).toHaveLength(6);
    hazardous.bands.forEach(band => expect(band.height).toBeGreaterThan(0));
  });

  it('places grid lines inside the plot', () => {
    buildChartGeometry([50]).gridLines.forEach(line => {
      expect(line.y).toBeGreaterThanOrEqual(CHART_DIMENSIONS.padding.top);
    });
  });
});
