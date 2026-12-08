import en from '../i18n/en.json'
import { setLocale } from './i18n'
import {
  LOW_GT_SCORE,
  NEW_POOL_DAYS,
  RED_LIQUIDITY_USD,
  RED_TOP10_PCT,
  YELLOW_LIQUIDITY_USD,
  YELLOW_TOP10_PCT,
} from './risk'
import { clueLines, gradeGuess, guessFeedbackKey, hypeLines, quizResult, type QuizToken } from './quiz'

const base: QuizToken = {
  address: 'x',
  symbol: 'HYPE',
  name: 'Hype',
  imageUrl: null,
  change24hPct: 312.5,
  volume24hUsd: 880_000,
  buys24h: 900,
  sells24h: 400,
  risk: {
    address: 'x',
    symbol: 'HYPE',
    name: 'Hype',
    mintAuthority: false,
    freezeAuthority: false,
    top10Pct: 20,
    liquidityUsd: 2_000_000,
    poolAgeDays: 300,
    gtScore: 80,
    isHoneypot: false,
  },
}

describe('gradeGuess', () => {
  it('is correct when the guess matches the risk light', () => {
    expect(gradeGuess(base, 'green')).toEqual({ correct: true, level: 'green', reasons: [] })
  })

  it('is wrong otherwise and still explains why', () => {
    const trap = { ...base, risk: { ...base.risk, liquidityUsd: 5_000 } }
    expect(gradeGuess(trap, 'green')).toEqual({ correct: false, level: 'red', reasons: ['very_low_liquidity'] })
  })
})

describe('hypeLines', () => {
  it('lists what a buyer sees first: the move, the volume and the buyers', () => {
    expect(hypeLines(base)).toEqual([
      { key: 'quiz.hype.change', vars: { change: '+312.5%' } },
      { key: 'quiz.hype.volume', vars: { volume: '$880,000.00' } },
      { key: 'quiz.hype.trades', vars: { buys: '900', sells: '400' } },
    ])
  })

  it('writes big trade counts with the app language separator', () => {
    setLocale('pt')
    const lines = hypeLines({ ...base, buys24h: 11897, sells24h: 12553 })
    setLocale('en')
    expect(lines).toContainEqual({ key: 'quiz.hype.trades', vars: { buys: '11.897', sells: '12.553' } })
  })

  it('skips numbers it does not have', () => {
    expect(hypeLines({ ...base, change24hPct: null, volume24hUsd: null, buys24h: null })).toEqual([])
  })
})

describe('quizResult', () => {
  it('counts right answers and picks a message by score', () => {
    expect(quizResult([true, true, true, true, true, true])).toEqual({
      right: 6,
      total: 6,
      messageKey: 'quiz.result.great',
    })
    expect(quizResult([true, true, true, false, false, false])).toEqual({
      right: 3,
      total: 6,
      messageKey: 'quiz.result.ok',
    })
    expect(quizResult([false, false, true, false, false, false])).toEqual({
      right: 1,
      total: 6,
      messageKey: 'quiz.result.learn',
    })
  })
})

describe('clueLines', () => {
  it('lists the facts the risk light reads, in plain words, without giving the verdict away', () => {
    expect(clueLines(base)).toEqual([
      { key: 'quiz.clue.liquidity', vars: { usd: '$2,000,000.00' } },
      { key: 'quiz.clue.top10', vars: { pct: 20 } },
      { key: 'quiz.clue.age', vars: { days: 300 } },
      { key: 'quiz.clue.mint.no', vars: {} },
      { key: 'quiz.clue.freeze.no', vars: {} },
      { key: 'quiz.clue.score', vars: { score: 80 } },
    ])
  })

  it('skips what is unknown and flags a token that cannot be sold', () => {
    const t = {
      ...base,
      risk: { ...base.risk, top10Pct: null, poolAgeDays: null, gtScore: null, mintAuthority: true, isHoneypot: true },
    }
    expect(clueLines(t).map((l) => l.key)).toEqual([
      'quiz.clue.liquidity',
      'quiz.clue.mint.yes',
      'quiz.clue.freeze.no',
      'quiz.clue.honeypot',
    ])
  })
})

describe('rules copy', () => {
  it('quotes the same thresholds the risk light uses', () => {
    const k = (n: number) => `$${n / 1000}k`
    expect(en['quiz.rules.red']).toContain(k(RED_LIQUIDITY_USD))
    expect(en['quiz.rules.red']).toContain(`${RED_TOP10_PCT}%`)
    expect(en['quiz.rules.yellow']).toContain(k(YELLOW_LIQUIDITY_USD))
    expect(en['quiz.rules.yellow']).toContain(`${YELLOW_TOP10_PCT}%`)
    expect(en['quiz.rules.yellow']).toContain(`${NEW_POOL_DAYS} days`)
    expect(en['quiz.rules.yellow']).toContain(`below ${LOW_GT_SCORE}`)
  })
})

describe('guessFeedbackKey', () => {
  it('explains each guess against the real light', () => {
    expect(guessFeedbackKey('green', 'red')).toBe('quiz.feedback.green_red')
    expect(guessFeedbackKey('red', 'red')).toBe('quiz.feedback.right_red')
  })
})
