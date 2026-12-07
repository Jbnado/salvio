import { applyCurrency, initCurrency, saveCurrency, type Currency } from '../lib/currency';
import { formatUsd, formatUsdShort } from '../lib/format';
import { getLocale } from '../lib/i18n';
import { createSharedState } from '../lib/sharedState';

/** The currency every price is shown in. formatUsd() reads the applied rate; this tells components when it changed. */
const currency = createSharedState<Currency>('usd');
let started: Promise<void> | null = null;

/** Runs once, after the locale is known (ProgressProvider). */
export function startCurrency(): Promise<void> {
  started ??= initCurrency(getLocale()).then(currency.set, () => {});
  return started;
}

/** The chosen currency and a setter, for Settings. */
export function useCurrency(): [Currency, (c: Currency) => void] {
  return [
    currency.use(),
    (c) => {
      void saveCurrency(c);
      void applyCurrency(c).then(currency.set);
    },
  ];
}

/**
 * Money formatters for a component that shows prices. Using them through this hook redraws the component
 * when the person picks another currency.
 */
export function useMoney() {
  currency.use();
  return { formatUsd, formatUsdShort };
}
