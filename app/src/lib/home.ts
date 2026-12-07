import type { Progress } from './progress'

export type LearnCard =
  | { kind: 'next'; lessonId: string; number: number; done: number; total: number }
  | { kind: 'challenge'; done: number; total: number }

/** The home's learning card: the next lesson to take, or the daily challenge once the course is done. */
export function learnCard(p: Progress, requiredIds: string[]): LearnCard {
  const total = requiredIds.length
  const done = requiredIds.filter((id) => p.completed.includes(id)).length
  const next = requiredIds.findIndex((id) => !p.completed.includes(id))
  if (next === -1) return { kind: 'challenge', done, total }
  return { kind: 'next', lessonId: requiredIds[next], number: next + 1, done, total }
}

export type Shortcuts = { receive: boolean; send: boolean; swap: boolean; check: boolean; checkup: boolean }

/** Which round shortcuts on the home work right now. Checking a token never needs a wallet. */
export function shortcutState(w: { connected: boolean; hasFunds: boolean }): Shortcuts {
  return {
    receive: w.connected,
    send: w.connected && w.hasFunds,
    swap: w.connected,
    check: true,
    checkup: w.connected,
  }
}
