import { useEffect, useState } from 'react';

/**
 * One value shared by the whole app (language, currency, practice mode): read it anywhere, change it anywhere,
 * and every component that uses it redraws.
 */
export function createSharedState<T>(initial: T) {
  let value = initial;
  const listeners = new Set<(v: T) => void>();

  const subscribe = (fn: (v: T) => void) => {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  };

  return {
    get: () => value,
    set(v: T) {
      value = v;
      listeners.forEach((fn) => fn(v));
    },
    subscribe,
    /** Hook: the current value, redrawing on every change. */
    use(): T {
      const [v, setV] = useState(value);
      useEffect(() => {
        setV(value); // it may have changed between render and subscribe
        return subscribe(setV);
      }, []);
      return v;
    },
  };
}
