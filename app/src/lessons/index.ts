import type { Lesson } from '../lib/lessonEngine';
import data from './lessons.json';

export const LESSONS = data as Lesson[];
export const REQUIRED_IDS = LESSONS.filter((l) => l.required).map((l) => l.id);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
