import type { Lesson } from './lessonEngine';
import { completeLesson, emptyProgress, isLessonUnlocked, isQuizUnlocked, unlockRealMode } from './progress';

const mk = (id: string, required = true): Lesson => ({ id, titleKey: id, xp: 10, required, cards: [] });
const ids = ['wallet', 'prices', 'receive'];

describe('progress', () => {
  it('completeLesson adds xp once (idempotent)', () => {
    const p1 = completeLesson(emptyProgress, mk('wallet'), ids);
    const p2 = completeLesson(p1, mk('wallet'), ids);
    expect(p2).toEqual({ completed: ['wallet'], xp: 10, realModeUnlocked: false });
  });

  it('unlocks real mode after all required lessons', () => {
    let p = emptyProgress;
    for (const id of ids) p = completeLesson(p, mk(id), ids);
    expect(p.realModeUnlocked).toBe(true);
  });

  it('optional lesson does not count toward unlock', () => {
    let p = completeLesson(emptyProgress, mk('skr', false), ids);
    p = completeLesson(p, mk('wallet'), ids);
    expect(p.realModeUnlocked).toBe(false);
  });

  it('unlockRealMode (skip) unlocks without lessons', () => {
    expect(unlockRealMode(emptyProgress).realModeUnlocked).toBe(true);
  });

  it('isLessonUnlocked: first always, next only after previous', () => {
    expect(isLessonUnlocked(emptyProgress, ids, 'wallet')).toBe(true);
    expect(isLessonUnlocked(emptyProgress, ids, 'prices')).toBe(false);
    const p = completeLesson(emptyProgress, mk('wallet'), ids);
    expect(isLessonUnlocked(p, ids, 'prices')).toBe(true);
  });

  it('isLessonUnlocked: optional lesson is always unlocked', () => {
    expect(isLessonUnlocked(emptyProgress, ids, 'skr')).toBe(true);
  });
});

describe('isQuizUnlocked', () => {
  it('opens "Trap or not?" once the risk lesson is done, or when real mode was opened early', () => {
    expect(isQuizUnlocked({ ...emptyProgress, completed: ['wallet', 'prices'] })).toBe(false);
    expect(isQuizUnlocked({ ...emptyProgress, completed: ['risk'] })).toBe(true);
    expect(isQuizUnlocked({ ...emptyProgress, realModeUnlocked: true })).toBe(true);
  });
});
