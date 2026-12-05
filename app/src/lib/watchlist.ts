import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_WATCHLIST } from './balances';

const KEY = 'watchlist:v1';

export async function loadWatchlist(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(KEY);
  const parsed: unknown = raw ? JSON.parse(raw) : null;
  return Array.isArray(parsed) && parsed.every((x) => typeof x === 'string') ? parsed : DEFAULT_WATCHLIST;
}

export async function saveWatchlist(mints: string[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify([...new Set(mints)]));
}
