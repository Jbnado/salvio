import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import en from '../i18n/en.json';
import pt from '../i18n/pt.json';

export type Locale = 'en' | 'pt';
const dicts: Record<Locale, Record<string, string>> = { en, pt };
const KEY = 'locale';

let current: Locale = 'en';
const listeners = new Set<(l: Locale) => void>();

export function setLocale(l: Locale) {
  current = l;
  listeners.forEach((fn) => fn(l));
}

export function getLocale(): Locale {
  return current;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  const s = dicts[current][key] ?? dicts.en[key];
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
  const [locale, setState] = useState<Locale>(current);
  useEffect(() => {
    listeners.add(setState);
    return () => void listeners.delete(setState);
  }, []);
  return [
    locale,
    (l: Locale) => {
      setLocale(l);
      void AsyncStorage.setItem(KEY, l);
    },
  ];
}
