import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lesson } from './lessonEngine';

/** Where someone left a lesson, so leaving and coming back picks up at the same card. */
const key = (lessonId: string) => `lesson:pos:v1:${lessonId}`;

/** The card to open: the saved one if it still exists in this lesson, else the first. */
export function resumeIndex(lesson: Lesson, saved: number | null): number {
  return saved !== null && Number.isInteger(saved) && saved >= 0 && saved < lesson.cards.length ? saved : 0;
}

export async function loadLessonPosition(lessonId: string): Promise<number | null> {
  const n = Number.parseInt((await AsyncStorage.getItem(key(lessonId))) ?? '', 10);
  return Number.isInteger(n) ? n : null;
}

export async function saveLessonPosition(lessonId: string, cardIndex: number): Promise<void> {
  await AsyncStorage.setItem(key(lessonId), String(cardIndex));
}

export async function clearLessonPosition(lessonId: string): Promise<void> {
  await AsyncStorage.removeItem(key(lessonId));
}
