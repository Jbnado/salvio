import AsyncStorage from '@react-native-async-storage/async-storage'
import type { FoundToken } from '../lib/api'

export const GAINERS_KEY = 'widget:gainers'

export async function cachedGainers(): Promise<FoundToken[] | null> {
  const raw = await AsyncStorage.getItem(GAINERS_KEY)
  return raw ? (JSON.parse(raw) as FoundToken[]) : null
}
