import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Progress } from './progress';

const KEY = 'onboarding:v1';

/** First launch only: three slips that say what Salvio is before the first lesson. */
export const ONBOARDING_STEPS = [
  { art: 'onb_learn', titleKey: 'onboarding.1.title', bodyKey: 'onboarding.1.body' },
  { art: 'onb_light', titleKey: 'onboarding.2.title', bodyKey: 'onboarding.2.body' },
  { art: 'onb_real', titleKey: 'onboarding.3.title', bodyKey: 'onboarding.3.body' },
] as const;

/** Anyone who already did a lesson or opened real mode knows the app: don't stop them with an intro. */
export function shouldShowOnboarding(seen: boolean, p: Progress): boolean {
  return !seen && p.completed.length === 0 && !p.realModeUnlocked;
}

export async function loadOnboardingSeen(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === '1';
}

export async function markOnboardingSeen(): Promise<void> {
  await AsyncStorage.setItem(KEY, '1');
}
