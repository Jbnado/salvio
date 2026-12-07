import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lesson } from './lessonEngine';

export type Progress = { completed: string[]; xp: number; realModeUnlocked: boolean };

export const emptyProgress: Progress = { completed: [], xp: 0, realModeUnlocked: false };
const KEY = 'progress:v1';

export function completeLesson(p: Progress, lesson: Lesson, requiredIds: string[]): Progress {
  if (p.completed.includes(lesson.id)) return p;
  const completed = [...p.completed, lesson.id];
  const allRequired = requiredIds.every((id) => completed.includes(id));
  return { completed, xp: p.xp + lesson.xp, realModeUnlocked: p.realModeUnlocked || allRequired };
}

export function unlockRealMode(p: Progress): Progress {
  return { ...p, realModeUnlocked: true };
}

/** The live quiz needs the risk lesson first: it is practice for reading the light, not a first-day game. */
export const QUIZ_AFTER_LESSON = 'risk';

export function isQuizUnlocked(p: Progress): boolean {
  return p.realModeUnlocked || p.completed.includes(QUIZ_AFTER_LESSON);
}

export function isLessonUnlocked(p: Progress, orderedRequiredIds: string[], lessonId: string): boolean {
  const i = orderedRequiredIds.indexOf(lessonId);
  if (i <= 0) return true;
  return p.completed.includes(orderedRequiredIds[i - 1]);
}

export async function loadProgress(): Promise<Progress> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? { ...emptyProgress, ...JSON.parse(raw) } : emptyProgress;
}

export async function saveProgress(p: Progress): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(p));
}
