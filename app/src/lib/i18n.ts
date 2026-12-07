import AsyncStorage from '@react-native-async-storage/async-storage';
import en from '../i18n/en.json';
import pt from '../i18n/pt.json';
import { createSharedState } from './sharedState';

export type Locale = 'en' | 'pt';
const dicts: Record<Locale, Record<string, string>> = { en, pt };
const KEY = 'locale';

const locale = createSharedState<Locale>('en');

export const setLocale = locale.set;
export const getLocale = locale.get;

export function t(key: string, vars?: Record<string, string | number>): string {
  const s = dicts[locale.get()][key] ?? dicts.en[key];
  if (s === undefined) {
    if (__DEV__ && process.env.NODE_ENV !== 'test') console.warn(`[i18n] missing key ${key}`);
    return key;
  }
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s;
}

export async function loadLocale(): Promise<void> {
  const saved = await AsyncStorage.getItem(KEY);
  if (saved === 'en' || saved === 'pt') setLocale(saved);
}

export function useLocale(): [Locale, (l: Locale) => void] {
  return [
    locale.use(),
    (l: Locale) => {
      setLocale(l);
      void AsyncStorage.setItem(KEY, l);
    },
  ];
}
