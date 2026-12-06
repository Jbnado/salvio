import type { ActionErrorKind } from './txErrors';

export type ActionId = 'connect_wallet' | 'receive_faucet' | 'scan_token' | 'send_sol' | 'swap_sim_memo' | 'stable_sim_memo';

export type LearnWidget = 'dex_compare' | 'time_machine' | 'quiz_link';

export type Card =
  | { kind: 'learn'; textKey: string; tokenAddress?: string; widget?: LearnWidget }
  | { kind: 'quiz'; questionKey: string; optionKeys: string[]; correctIndex: number; explainKey: string }
  | { kind: 'do'; action: ActionId; promptKey: string };

export type Lesson = { id: string; titleKey: string; xp: number; required: boolean; seekerFeatured?: boolean; cards: Card[] };

export type LessonState = {
  cardIndex: number;
  status: 'idle' | 'wrong' | 'acting' | 'action_failed' | 'done';
  lastError?: ActionErrorKind;
  signature?: string;
};

export type LessonEvent =
  | { type: 'NEXT' }
  | { type: 'ANSWER'; index: number }
  | { type: 'ACTION_START' }
  | { type: 'ACTION_OK'; signature?: string }
  | { type: 'ACTION_FAILED'; error: ActionErrorKind };

export const initialLessonState: LessonState = { cardIndex: 0, status: 'idle' };

function advance(lesson: Lesson, s: LessonState, signature?: string): LessonState {
  const last = s.cardIndex >= lesson.cards.length - 1;
  if (last) return signature ? { cardIndex: s.cardIndex, status: 'done', signature } : { cardIndex: s.cardIndex, status: 'done' };
  return { cardIndex: s.cardIndex + 1, status: 'idle' };
}

export function lessonReducer(lesson: Lesson, state: LessonState, ev: LessonEvent): LessonState {
  if (state.status === 'done') return state;
  const card = lesson.cards[state.cardIndex];
  switch (ev.type) {
    case 'NEXT':
      return card?.kind === 'learn' ? advance(lesson, state) : state;
    case 'ANSWER':
      if (card?.kind !== 'quiz') return state;
      return ev.index === card.correctIndex ? advance(lesson, state) : { cardIndex: state.cardIndex, status: 'wrong' };
    case 'ACTION_START':
      return card?.kind === 'do' ? { cardIndex: state.cardIndex, status: 'acting' } : state;
    case 'ACTION_OK':
      return card?.kind === 'do' ? advance(lesson, state, ev.signature) : state;
    case 'ACTION_FAILED':
      return card?.kind === 'do' ? { cardIndex: state.cardIndex, status: 'action_failed', lastError: ev.error } : state;
  }
}
