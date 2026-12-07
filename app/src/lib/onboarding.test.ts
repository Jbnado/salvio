import AsyncStorage from '@react-native-async-storage/async-storage';
import en from '../i18n/en.json';
import pt from '../i18n/pt.json';
import { loadOnboardingSeen, markOnboardingSeen, ONBOARDING_STEPS, shouldShowOnboarding } from './onboarding';
import { emptyProgress } from './progress';

beforeEach(() => AsyncStorage.clear());

describe('shouldShowOnboarding', () => {
  it('shows on a true first launch', () => {
    expect(shouldShowOnboarding(false, emptyProgress)).toBe(true);
  });
  it('never shows again once seen', () => {
    expect(shouldShowOnboarding(true, emptyProgress)).toBe(false);
  });
  it('skips people who already used the app before onboarding existed', () => {
    expect(shouldShowOnboarding(false, { ...emptyProgress, completed: ['wallet'] })).toBe(false);
    expect(shouldShowOnboarding(false, { ...emptyProgress, realModeUnlocked: true })).toBe(false);
  });
});

describe('onboarding storage', () => {
  it('remembers that it was seen', async () => {
    expect(await loadOnboardingSeen()).toBe(false);
    await markOnboardingSeen();
    expect(await loadOnboardingSeen()).toBe(true);
  });
});

describe('onboarding copy', () => {
  it('has three steps', () => {
    expect(ONBOARDING_STEPS).toHaveLength(3);
  });
  it.each([['en', en], ['pt', pt]] as const)('%s has a title and body for every step', (_loc, dict) => {
    const d = dict as Record<string, string>;
    for (const s of ONBOARDING_STEPS) {
      expect(d[s.titleKey]).toBeTruthy();
      expect(d[s.bodyKey]).toBeTruthy();
    }
    for (const k of ['onboarding.skip', 'onboarding.next', 'onboarding.start', 'onboarding.step']) expect(d[k]).toBeTruthy();
  });
});
