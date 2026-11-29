/**
 * Small, pure numeric helpers shared by the models and the UI.
 */

/**
 * Rounds a number to a fixed number of decimal places.
 * @param value - Number to round
 * @param decimals - Decimal places to keep (default 0)
 */
export function roundTo(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Restricts a number to the inclusive range [min, max].
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Arithmetic mean of the non-null values, or `null` when there are none.
 */
export function meanOf(values: ReadonlyArray<number | null | undefined>): number | null {
  const present = values.filter((v): v is number => v != null);
  if (present.length === 0) return null;
  return present.reduce((sum, v) => sum + v, 0) / present.length;
}

/**
 * Parses user-typed numeric input and clamps it to a range.
 * Empty or non-numeric input resolves to `min`.
 * @param raw - Raw input string (e.g. from an `<input type="number">`)
 * @param min - Smallest allowed value
 * @param max - Largest allowed value
 * @param integer - When true, the fractional part is discarded
 */
export function parseBoundedNumber(
  raw: string,
  min: number,
  max: number,
  integer: boolean,
): number {
  const parsed = integer ? Number.parseInt(raw, 10) : Number.parseFloat(raw);
  if (Number.isNaN(parsed)) return min;
  return clamp(parsed, min, max);
}
