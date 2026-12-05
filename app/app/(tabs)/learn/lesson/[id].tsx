import { useLocalSearchParams } from 'expo-router'
import { LessonPlayer } from '@/src/features/learn/LessonPlayer'

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <LessonPlayer lessonId={String(id)} />
}
