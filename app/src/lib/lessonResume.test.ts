import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lesson } from './lessonEngine';
import { clearLessonPosition, loadLessonPosition, resumeIndex, saveLessonPosition } from './lessonResume';

const lesson: Lesson = {
  id: 'wallet',
  titleKey: 'x',
  xp: 10,
  required: true,
  cards: [
    { kind: 'learn', textKey: 'a' },
    { kind: 'learn', textKey: 'b' },
    { kind: 'learn', textKey: 'c' },
  ],
};

describe('resumeIndex', () => {
  it('starts at the saved card', () => {
    expect(resumeIndex(lesson, 2)).toBe(2);
  });

  it('starts from the beginning when nothing was saved', () => {
    expect(resumeIndex(lesson, null)).toBe(0);
  });

  it('starts from the beginning when the saved card no longer exists (lesson got shorter)', () => {
    expect(resumeIndex(lesson, 3)).toBe(0);
    expect(resumeIndex(lesson, -1)).toBe(0);
    expect(resumeIndex(lesson, 1.5)).toBe(0);
  });
});

describe('lesson position storage', () => {
  beforeEach(() => AsyncStorage.clear());

  it('saves, loads and clears the card per lesson', async () => {
    await saveLessonPosition('wallet', 2);
    await saveLessonPosition('send', 1);
    expect(await loadLessonPosition('wallet')).toBe(2);
    expect(await loadLessonPosition('send')).toBe(1);
    await clearLessonPosition('wallet');
    expect(await loadLessonPosition('wallet')).toBeNull();
    expect(await loadLessonPosition('send')).toBe(1);
  });

  it('reads garbage as nothing saved', async () => {
    await AsyncStorage.setItem('lesson:pos:v1:wallet', 'abc');
    expect(await loadLessonPosition('wallet')).toBeNull();
  });
});
