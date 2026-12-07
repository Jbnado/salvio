import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFx, type FxRates } from './api';
import { setDisplayCurrency } from './format';
import type { Locale } from './i18n';

/** Currencies the person can pick in Settings. Prices come in USD from CoinGecko and are converted with its /exchange_rates. */
export const CURRENCIES = ['usd', 'brl', 'eur', 'gbp', 'mxn', 'ars', 'inr', 'jpy', 'cad', 'aud'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const isCurrency = (c: unknown): c is Currency => CURRENCIES.includes(c as Currency);
export const defaultCurrency = (l: Locale): Currency => (l === 'pt' ? 'brl' : 'usd');

/** Each currency written the way its own people write it. */
const NUMBER_LOCALE: Partial<Record<Currency, string>> = { brl: 'pt-BR', ars: 'es-AR', inr: 'en-IN' };
const NO_DECIMALS: Currency[] = ['jpy'];
/** CoinGecko writes the peso as a bare "$", which reads as dollars. */
const UNIT: Partial<Record<Currency, string>> = { ars: 'AR$' };

const CHOICE_KEY = 'currency:v1';
const RATES_KEY = 'currency:rates:v1';

export async function loadCurrency(): Promise<Currency | null> {
  const c = await AsyncStorage.getItem(CHOICE_KEY);
  return isCurrency(c) ? c : null;
}

export async function saveCurrency(c: Currency): Promise<void> {
  await AsyncStorage.setItem(CHOICE_KEY, c);
}

async function rates(): Promise<FxRates | null> {
  try {
    const fresh = await getFx();
    await AsyncStorage.setItem(RATES_KEY, JSON.stringify(fresh));
    return fresh;
  } catch {
    try {
      return JSON.parse((await AsyncStorage.getItem(RATES_KEY)) ?? 'null');
    } catch {
      return null;
    }
  }
}

/** Makes every formatUsd() show the chosen currency. Returns the currency actually applied (USD when no rate is known). */
export async function applyCurrency(c: Currency): Promise<Currency> {
  const r = c === 'usd' ? null : (await rates())?.[c];
  const applied: Currency = r ? c : 'usd';
  setDisplayCurrency({
    unit: (r && UNIT[applied]) ?? r?.unit ?? '$',
    perUsd: r?.perUsd ?? 1,
    locale: NUMBER_LOCALE[applied] ?? 'en-US',
    decimals: NO_DECIMALS.includes(applied) ? 0 : 2,
  });
  return applied;
}

/** The saved choice, or the language's default, applied to formatUsd. Call after the locale is loaded. */
export async function initCurrency(locale: Locale): Promise<Currency> {
  return applyCurrency((await loadCurrency()) ?? defaultCurrency(locale));
}
