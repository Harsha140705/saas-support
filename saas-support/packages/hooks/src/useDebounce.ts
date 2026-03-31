import { useState, useEffect } from 'react';

/**
 * useDebounce — returns a debounced version of the value.
 * Useful for search inputs to prevent firing API calls on every keystroke.
 *
 * @param value - The value to debounce
 * @param delayMs - Delay in milliseconds (default 300ms)
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return (): void => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  return debouncedValue;
}
