import { describe, it, expect } from 'vitest';
import { useDebounce } from './useDebounce';

describe('useDebounce hook', () => {
  it('should return the initial value immediately', () => {
    const value = 'test-value';
    const debouncedValue = useDebounce(value);
    expect(debouncedValue).toBe(value);
  });

  it('should work with different types of values', () => {
    expect(useDebounce(123)).toBe(123);
    expect(useDebounce(true)).toBe(true);
    expect(useDebounce({ key: 'val' })).toEqual({ key: 'val' });
  });
});
