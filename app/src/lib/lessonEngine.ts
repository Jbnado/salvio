import type { ActionErrorKind } from './txErrors'

export type ActionId =
  'connect_wallet' | 'receive_faucet' | 'scan_token' | 'send_sol' | 'swap_sim_memo' | 'stable_sim_memo'

export type LearnWidget = 'dex_compare' | 'time_machine' | 'quiz_link'

export type Card =
  | { kind: 'learn'; textKey: string; tokenAddress?: string; widget?: LearnWidget }
  | {
      kind: 'quiz'
      questionKey: string
      optionKeys: string[]
      correctIndex: number
      explainKey: string
      feedbackKeys?: string[]
    }
  | { kind: 'do'; action: ActionId; promptKey: string }

export type Lesson = {
  id: string
  titleKey: string
  xp: number
  required: boolean
  seekerFeatured?: boolean
  cards: Card[]
}

export type LessonState = {
  cardIndex: number
  status: 'idle' | 'wrong' | 'right' | 'acting' | 'action_failed' | 'done'
  /** The option the person picked last on a quiz card, to show what that choice means. */
  picked?: number
  /** Wrong options already tried on this quiz card: they can't be picked again. */
  ruledOut?: number[]
  lastError?: ActionErrorKind
  signature?: string
}

export type LessonEvent =
  | { type: 'NEXT' }
  | { type: 'ANSWER'; index: number }
  | { type: 'ACTION_START' }
  | { type: 'ACTION_OK'; signature?: string }
  | { type: 'ACTION_FAILED'; error: ActionErrorKind }

/** Actions that open the wallet to sign a devnet transaction: the wallet must be on Devnet. */
export function needsWalletSignature(a: ActionId): boolean {
  return a === 'send_sol' || a === 'swap_sim_memo' || a === 'stable_sim_memo'
}

/**
 * Practice mode runs lessons in the practice wallet, except connecting: lesson 1 always uses the real wallet
 * (connect + sign a message, no SOL or network switch needed), so the real Mobile Wallet Adapter flow is part of every run.
 */
export function usesPracticeWallet(mode: 'sim' | 'devnet', a: ActionId): boolean {
  return mode === 'sim' && a !== 'connect_wallet'
}

export const initialLessonState: LessonState = { cardIndex: 0, status: 'idle' }

function advance(lesson: Lesson, s: LessonState, signature?: string): LessonState {
  const last = s.cardIndex >= lesson.cards.length - 1
  if (last)
    return signature
      ? { cardIndex: s.cardIndex, status: 'done', signature }
      : { cardIndex: s.cardIndex, status: 'done' }
  return { cardIndex: s.cardIndex + 1, status: 'idle' }
}

export function lessonReducer(lesson: Lesson, state: LessonState, ev: LessonEvent): LessonState {
  if (state.status === 'done') return state
  const card = lesson.cards[state.cardIndex]
  switch (ev.type) {
    case 'NEXT':
      if (card?.kind === 'learn' || (card?.kind === 'quiz' && state.status === 'right')) return advance(lesson, state)
      return state
    case 'ANSWER':
      if (card?.kind !== 'quiz' || state.status === 'right' || state.ruledOut?.includes(ev.index)) return state
      if (ev.index === card.correctIndex)
        return { cardIndex: state.cardIndex, status: 'right', picked: ev.index, ruledOut: state.ruledOut ?? [] }
      return {
        cardIndex: state.cardIndex,
        status: 'wrong',
        picked: ev.index,
        ruledOut: [...(state.ruledOut ?? []), ev.index],
      }
    case 'ACTION_START':
      return card?.kind === 'do' ? { cardIndex: state.cardIndex, status: 'acting' } : state
    case 'ACTION_OK':
      return card?.kind === 'do' ? advance(lesson, state, ev.signature) : state
    case 'ACTION_FAILED':
      return card?.kind === 'do' ? { cardIndex: state.cardIndex, status: 'action_failed', lastError: ev.error } : state
  }
}
