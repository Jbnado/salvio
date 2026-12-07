import { compareRows, compareTakeaway } from './compare'

describe('compareRows', () => {
  const cmp = {
    best: { outAmount: '136000000', routeLabel: 'Hadron 100%' },
    dexes: [
      { name: 'Raydium', outAmount: '135000000' },
      { name: 'Orca', outAmount: null },
      { name: 'Meteora', outAmount: '134500000' },
    ],
  }

  it('converts to UI amounts, sorts best first and drops DEXs without a route', () => {
    expect(compareRows(cmp, 6)).toEqual({
      jupiter: 136,
      route: 'Hadron 100%',
      dexes: [
        { name: 'Raydium', amount: 135, lessThanJupiter: 1 },
        { name: 'Meteora', amount: 134.5, lessThanJupiter: 1.5 },
      ],
    })
  })

  it('never reports a negative gap when a single DEX quotes more than the combined route', () => {
    const r = compareRows(
      { best: { outAmount: '100', routeLabel: '' }, dexes: [{ name: 'Orca', outAmount: '101' }] },
      0,
    )
    expect(r.dexes[0].lessThanJupiter).toBe(0)
  })
})

describe('compareTakeaway', () => {
  it('names the worst single DEX and how much more the combined route gives', () => {
    const rows = {
      jupiter: 136,
      route: 'x',
      dexes: [
        { name: 'A', amount: 135.5, lessThanJupiter: 0.5 },
        { name: 'B', amount: 133, lessThanJupiter: 3 },
      ],
    }
    expect(compareTakeaway(rows)).toEqual({ key: 'compare.take.gain', vars: { dex: 'B', usdc: '3' } })
  })
  it('says so when no single DEX is behind', () => {
    const rows = { jupiter: 136, route: 'x', dexes: [{ name: 'A', amount: 136, lessThanJupiter: 0 }] }
    expect(compareTakeaway(rows)).toEqual({ key: 'compare.take.same', vars: {} })
  })
})
