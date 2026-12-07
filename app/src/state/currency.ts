import { useEffect, useState } from 'react';
import { applyCurrency, initCurrency, saveCurrency, type Currency } from '../lib/currency';
import { getLocale } from '../lib/i18n';

/**
 * The currency every price is shown in. Screens that show money call this hook so they redraw when it changes;
 * formatUsd() itself reads the applied currency.
 */
let current: Currency = 'usd';
let started: Promise<void> | null = null;
const listeners = new Set<(c: Currency) => void>();

function publish(c: Currency) {
  current = c;
  listeners.forEach((fn) => fn(c));
}

/** Runs once, after the locale is known (ProgressProvider). */
export function startCurrency(): Promise<void> {
  started ??= initCurrency(getLocale()).then(publish, () => {});
  return started;
}

export function useCurrency(): [Currency, (c: Currency) => void] {
  const [currency, setCurrency] = useState<Currency>(current);
  useEffect(() => {
    listeners.add(setCurrency);
    setCurrency(current);
    return () => void listeners.delete(setCurrency);
  }, []);
  return [
    currency,
    (c) => {
      void saveCurrency(c);
      void applyCurrency(c).then(publish);
    },
  ];
}
