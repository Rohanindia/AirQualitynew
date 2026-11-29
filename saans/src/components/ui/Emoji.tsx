/**
 * Decorative emoji. Hidden from screen readers so headings are announced as
 * "Morning" rather than "sunrise Morning".
 */
export function Emoji({ symbol }: { symbol: string }) {
  return (
    <span aria-hidden="true" className="mr-1.5">
      {symbol}
    </span>
  );
}
