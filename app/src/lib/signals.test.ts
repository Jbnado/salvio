import { describeSignals, type TokenSignals } from './signals'

const calm: TokenSignals = {
  holdersNow: 1_015_145,
  holdersChange7dPct: 1.2,
  topHolderPct: 4,
  bigBuys: 4,
  bigSells: 4,
  bigBuyUsd: 6255.17,
  bigSellUsd: 6543.23,
}

describe('describeSignals', () => {
  it('describes a calm token in neutral tones', () => {
    expect(describeSignals(calm)).toEqual([
      { key: 'signals.holders.growing', tone: 'good', vars: { count: '1,015,145', change: '+1.2%' } },
      { key: 'signals.top.ok', tone: 'neutral', vars: { pct: '4.0%' } },
      {
        key: 'signals.trades.balanced',
        tone: 'neutral',
        vars: { buys: '4', sells: '4', buyUsd: '$6,255.17', sellUsd: '$6,543.23' },
      },
    ])
  })

  it('warns when holders leave, one wallet holds a lot, and big holders sell', () => {
    const lines = describeSignals({
      ...calm,
      holdersChange7dPct: -12,
      topHolderPct: 35,
      bigSells: 9,
      bigSellUsd: 90_000,
      bigBuys: 2,
      bigBuyUsd: 5_000,
    })
    expect(lines.map((l) => [l.key, l.tone])).toEqual([
      ['signals.holders.leaving', 'bad'],
      ['signals.top.whale', 'bad'],
      ['signals.trades.selling', 'bad'],
    ])
  })

  it('notes a flat holder count and buying pressure', () => {
    const lines = describeSignals({ ...calm, holdersChange7dPct: -0.5, bigBuyUsd: 50_000, bigSellUsd: 10_000 })
    expect(lines.map((l) => [l.key, l.tone])).toEqual([
      ['signals.holders.flat', 'neutral'],
      ['signals.top.ok', 'neutral'],
      ['signals.trades.buying', 'good'],
    ])
  })

  it('says there were no big trades, and skips what is missing', () => {
    expect(
      describeSignals({
        ...calm,
        holdersNow: null,
        holdersChange7dPct: null,
        topHolderPct: null,
        bigBuys: 0,
        bigSells: 0,
        bigBuyUsd: 0,
        bigSellUsd: 0,
      }),
    ).toEqual([{ key: 'signals.trades.none', tone: 'neutral', vars: {} }])
    expect(describeSignals({ ...calm, bigBuys: null, bigSells: null })).toHaveLength(2)
  })
})
