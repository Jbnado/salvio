import { learnCard, shortcutState } from './home'
import { emptyProgress } from './progress'

const REQ = ['wallet', 'prices', 'receive', 'risk', 'send']

describe('learnCard', () => {
  it('points to the first required lesson not done yet', () => {
    expect(learnCard({ ...emptyProgress, completed: ['wallet', 'prices'] }, REQ)).toEqual({
      kind: 'next',
      lessonId: 'receive',
      number: 3,
      done: 2,
      total: 5,
    })
  })
  it('a fresh start points to lesson 1', () => {
    expect(learnCard(emptyProgress, REQ)).toMatchObject({ kind: 'next', lessonId: 'wallet', number: 1, done: 0 })
  })
  it('all required lessons done: the daily challenge takes the card', () => {
    expect(learnCard({ ...emptyProgress, completed: REQ }, REQ)).toEqual({ kind: 'challenge', done: 5, total: 5 })
  })
})

describe('shortcutState', () => {
  it('no wallet connected: only the shortcuts that need no wallet work', () => {
    expect(shortcutState({ connected: false, hasFunds: false })).toEqual({
      receive: false,
      send: false,
      swap: false,
      check: true,
      checkup: false,
    })
  })
  it('an empty wallet can receive and check, not send', () => {
    expect(shortcutState({ connected: true, hasFunds: false })).toMatchObject({
      receive: true,
      send: false,
      swap: true,
    })
  })
  it('a wallet with funds can do everything', () => {
    expect(Object.values(shortcutState({ connected: true, hasFunds: true })).every(Boolean)).toBe(true)
  })
})
