import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AQI_CATEGORIES } from '@/lib/constants';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function relativeLuminance(hex: string): number {
  const linearize = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = hexToRgb(hex).map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseTokens(block: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const match of block.matchAll(/(--color-[a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

function loadThemeTokens(): { light: Record<string, string>; dark: Record<string, string> } {
  const css = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');
  const [lightPart, darkPart = ''] = css.split('@media (prefers-color-scheme: dark)');
  return {
    light: parseTokens(lightPart),
    dark: parseTokens(darkPart),
  };
}

describe('WCAG 2.2 contrast for design tokens', () => {
  const { light, dark } = loadThemeTokens();

  const textTokens = [
    '--color-foreground',
    '--color-muted',
    '--color-link',
    '--color-danger',
    '--color-success-text',
  ] as const;

  const uiTokens = ['--color-border-strong', '--color-focus', '--color-chart-line'] as const;

  describe.each([
    ['light', light],
    ['dark', dark],
  ])('%s theme', (_themeName, tokens) => {
    const surfaces = ['--color-background', '--color-card'] as const;

    it.each(textTokens.flatMap(fg => surfaces.map(bg => [fg, bg] as const)))(
      '%s on %s meets ≥ 4.5:1',
      (fg, bg) => {
        expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5);
      },
    );

    it.each([
      ['--color-primary-foreground', '--color-primary'],
      ['--color-primary-foreground', '--color-primary-hover'],
    ] as const)('%s on %s meets ≥ 4.5:1', (fg, bg) => {
      expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5);
    });

    it.each(uiTokens.flatMap(fg => surfaces.map(bg => [fg, bg] as const)))(
      '%s on %s meets ≥ 3:1',
      (fg, bg) => {
        expect(contrastRatio(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(3);
      },
    );
  });

  it.each(AQI_CATEGORIES)('AQI badge "$label" meets ≥ 4.5:1', category => {
    expect(contrastRatio(category.textColor, category.color)).toBeGreaterThanOrEqual(4.5);
  });
});
