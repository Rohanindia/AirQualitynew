import { describe, expect, it } from 'vitest';
import { errorName, isAbortError, isTimeoutOrAbort } from '@/lib/errors';

describe('error helpers', () => {
  it('reads names from errors and error-like objects', () => {
    expect(errorName(new TypeError('x'))).toBe('TypeError');
    expect(errorName({ name: 'Custom' })).toBe('Custom');
    expect(errorName({ name: 42 })).toBeUndefined();
    expect(errorName(null)).toBeUndefined();
    expect(errorName('AbortError')).toBeUndefined();
  });

  it('recognises cancellations and timeouts across realms', () => {
    expect(isAbortError(new DOMException('x', 'AbortError'))).toBe(true);
    expect(isAbortError(new Error('x'))).toBe(false);
    expect(isTimeoutOrAbort(new DOMException('x', 'TimeoutError'))).toBe(true);
    expect(isTimeoutOrAbort({ name: 'AbortError' })).toBe(true);
    expect(isTimeoutOrAbort(new Error('x'))).toBe(false);
  });
});
