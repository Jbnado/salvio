import { chartShape } from './chart'

describe('chartShape', () => {
  const pts = [
    { t: 1, usd: 2 },
    { t: 2, usd: 4 },
    { t: 3, usd: 3 },
  ]
  it('maps the oldest point to the left and the highest price to the top', () => {
    const s = chartShape(pts, 100, 50)!
    expect(s.line).toBe('M0,50 L50,0 L100,25')
    expect(s.area).toBe('M0,50 L50,0 L100,25 L100,50 L0,50 Z')
    expect(s).toMatchObject({ min: 2, max: 4, first: 2, last: 3, changePct: 50, up: true })
  })
  it('a flat price is drawn across the middle', () => {
    expect(
      chartShape(
        [
          { t: 1, usd: 5 },
          { t: 2, usd: 5 },
        ],
        100,
        50,
      )!.line,
    ).toBe('M0,25 L100,25')
  })
  it('needs at least two points', () => {
    expect(chartShape([{ t: 1, usd: 5 }], 100, 50)).toBeNull()
    expect(chartShape([], 100, 50)).toBeNull()
  })
})
