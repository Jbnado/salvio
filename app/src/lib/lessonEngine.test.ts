import {
  initialLessonState,
  lessonReducer,
  needsWalletSignature,
  usesPracticeWallet,
  type Lesson,
} from './lessonEngine'

const lesson: Lesson = {
  id: 'send',
  titleKey: 'lesson.send.title',
  xp: 20,
  required: true,
  cards: [
    { kind: 'learn', textKey: 'a' },
    { kind: 'quiz', questionKey: 'q', optionKeys: ['o1', 'o2'], correctIndex: 1, explainKey: 'e' },
    { kind: 'do', action: 'send_sol', promptKey: 'p' },
  ],
}

describe('lessonReducer', () => {
  it('NEXT advances a learn card', () => {
    expect(lessonReducer(lesson, initialLessonState, { type: 'NEXT' })).toEqual({ cardIndex: 1, status: 'idle' })
  })

  it('wrong ANSWER keeps the card, marks it wrong and remembers the pick', () => {
    const s = lessonReducer(lesson, { cardIndex: 1, status: 'idle' }, { type: 'ANSWER', index: 0 })
    expect(s).toEqual({ cardIndex: 1, status: 'wrong', picked: 0, ruledOut: [0] })
  })

  it('a wrong option is ruled out: picking it again does nothing', () => {
    const three: Lesson = {
      ...lesson,
      cards: [{ kind: 'quiz', questionKey: 'q', optionKeys: ['a', 'b', 'c'], correctIndex: 2, explainKey: 'e' }],
    }
    const s1 = lessonReducer(three, initialLessonState, { type: 'ANSWER', index: 0 })
    expect(lessonReducer(three, s1, { type: 'ANSWER', index: 0 })).toBe(s1)
    const s2 = lessonReducer(three, s1, { type: 'ANSWER', index: 1 })
    expect(s2).toEqual({ cardIndex: 0, status: 'wrong', picked: 1, ruledOut: [0, 1] })
    expect(lessonReducer(three, s2, { type: 'ANSWER', index: 2 })).toEqual({
      cardIndex: 0,
      status: 'right',
      picked: 2,
      ruledOut: [0, 1],
    })
  })

  it('right ANSWER stays on the card to show why, then NEXT advances', () => {
    const s = lessonReducer(
      lesson,
      { cardIndex: 1, status: 'wrong', picked: 0, ruledOut: [0] },
      { type: 'ANSWER', index: 1 },
    )
    expect(s).toEqual({ cardIndex: 1, status: 'right', picked: 1, ruledOut: [0] })
    expect(lessonReducer(lesson, s, { type: 'NEXT' })).toEqual({ cardIndex: 2, status: 'idle' })
  })

  it('ignores more answers once the right one is picked', () => {
    const s = lessonReducer(lesson, { cardIndex: 1, status: 'right', picked: 1 }, { type: 'ANSWER', index: 0 })
    expect(s).toEqual({ cardIndex: 1, status: 'right', picked: 1 })
  })

  it('NEXT does not skip a quiz or do card', () => {
    expect(lessonReducer(lesson, { cardIndex: 1, status: 'idle' }, { type: 'NEXT' })).toEqual({
      cardIndex: 1,
      status: 'idle',
    })
    expect(lessonReducer(lesson, { cardIndex: 1, status: 'wrong', picked: 0 }, { type: 'NEXT' })).toEqual({
      cardIndex: 1,
      status: 'wrong',
      picked: 0,
    })
    expect(lessonReducer(lesson, { cardIndex: 2, status: 'idle' }, { type: 'NEXT' })).toEqual({
      cardIndex: 2,
      status: 'idle',
    })
  })

  it('ACTION_START sets acting', () => {
    expect(lessonReducer(lesson, { cardIndex: 2, status: 'idle' }, { type: 'ACTION_START' })).toEqual({
      cardIndex: 2,
      status: 'acting',
    })
  })

  it('ACTION_FAILED keeps cardIndex and records the error', () => {
    const s = lessonReducer(
      lesson,
      { cardIndex: 2, status: 'acting' },
      { type: 'ACTION_FAILED', error: 'user_rejected' },
    )
    expect(s).toEqual({ cardIndex: 2, status: 'action_failed', lastError: 'user_rejected' })
  })

  it('ACTION_OK on the last card finishes with signature', () => {
    const s = lessonReducer(lesson, { cardIndex: 2, status: 'acting' }, { type: 'ACTION_OK', signature: 'sig' })
    expect(s).toEqual({ cardIndex: 2, status: 'done', signature: 'sig' })
  })

  it('NEXT on the last learn card finishes the lesson', () => {
    const short: Lesson = { ...lesson, cards: [{ kind: 'learn', textKey: 'a' }] }
    expect(lessonReducer(short, initialLessonState, { type: 'NEXT' })).toEqual({ cardIndex: 0, status: 'done' })
  })
})

describe('needsWalletSignature', () => {
  it('is true only for actions the wallet must sign on devnet', () => {
    expect(['send_sol', 'swap_sim_memo', 'stable_sim_memo'].every((a) => needsWalletSignature(a as never))).toBe(true)
    expect(['connect_wallet', 'receive_faucet', 'scan_token'].some((a) => needsWalletSignature(a as never))).toBe(false)
  })
})

describe('usesPracticeWallet', () => {
  it('in practice mode everything runs in the practice wallet except connecting, which always uses the real wallet', () => {
    expect(usesPracticeWallet('sim', 'connect_wallet')).toBe(false)
    expect(
      ['receive_faucet', 'send_sol', 'swap_sim_memo', 'stable_sim_memo'].every((a) =>
        usesPracticeWallet('sim', a as never),
      ),
    ).toBe(true)
  })

  it('in devnet mode nothing is simulated', () => {
    expect(usesPracticeWallet('devnet', 'send_sol')).toBe(false)
  })
})
