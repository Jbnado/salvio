import en from '../i18n/en.json'
import pt from '../i18n/pt.json'
import { isValidSolanaAddress } from '../lib/address'
import type { Card, Lesson } from '../lib/lessonEngine'
import { artFor } from '../ui/art/names'
import { LESSONS, REQUIRED_IDS } from './index'

const keysOf = (c: Card): string[] =>
  c.kind === 'learn' ? [c.textKey] : c.kind === 'quiz' ? [c.questionKey, c.explainKey, ...c.optionKeys] : [c.promptKey]

describe('lessons.json', () => {
  it('has unique ids', () => {
    const ids = LESSONS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps required lessons in the planned order', () => {
    expect(REQUIRED_IDS).toEqual(['wallet', 'prices', 'coingecko', 'receive', 'risk', 'send', 'swap', 'stablecoins'])
  })

  it('has the optional seeker-featured skr lesson', () => {
    expect(LESSONS.find((l) => l.id === 'skr')).toMatchObject({ required: false, seekerFeatured: true })
  })

  it.each(['en', 'pt'] as const)('every key exists in %s', (loc) => {
    const dict: Record<string, string> = loc === 'en' ? en : pt
    const missing = LESSONS.flatMap((l: Lesson) => [l.titleKey, ...l.cards.flatMap(keysOf)]).filter((k) => !(k in dict))
    expect(missing).toEqual([])
  })

  it('quiz correctIndex is within options', () => {
    for (const l of LESSONS)
      for (const c of l.cards) if (c.kind === 'quiz') expect(c.correctIndex).toBeLessThan(c.optionKeys.length)
  })

  it('each lesson has 3 to 6 cards and at most one "do" card', () => {
    for (const l of LESSONS) {
      expect(l.cards.length).toBeGreaterThanOrEqual(3)
      expect(l.cards.length).toBeLessThanOrEqual(6)
      expect(l.cards.filter((c) => c.kind === 'do').length).toBeLessThanOrEqual(1)
    }
  })

  it('example token addresses are valid', () => {
    for (const l of LESSONS)
      for (const c of l.cards)
        if (c.kind === 'learn' && c.tokenAddress) expect(isValidSolanaAddress(c.tokenAddress)).toBe(true)
  })
})

describe('illustrations', () => {
  it('every learn card has its own drawing, and no drawing repeats', () => {
    const arts = LESSONS.flatMap((l) =>
      l.cards.map((c, i) => (c.kind === 'learn' ? artFor(l.id, i) : 'skip')).filter((a) => a !== 'skip'),
    )
    expect(arts).not.toContain(null)
    expect(new Set(arts).size).toBe(arts.length)
  })
})
