import { classifySpam, dustFromLookalikes } from './spam'

const KNOWN = 'GNP8LCKqJevCZMXaGYMqEC9FfzaNUgtToJv2yu9Vqsnp'
const FAKE = 'GNP8zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzVqsnp'

describe('classifySpam', () => {
  it('flags a url in the name', () => {
    expect(classifySpam({ symbol: 'GIFT', name: 'Claim at bonus-sol.xyz', usd: 1 }, 'green')).toContain('url_in_name')
    expect(classifySpam({ symbol: 'visit https://x.io', name: 'Token', usd: 1 }, null)).toContain('url_in_name')
  })
  it('flags no market price', () => {
    expect(classifySpam({ symbol: 'ABC', name: 'Abc', usd: null }, null)).toEqual(['no_market_price'])
  })
  it('flags red risk', () => {
    expect(classifySpam({ symbol: 'ABC', name: 'Abc', usd: 3 }, 'red')).toEqual(['red_risk'])
  })
  it('does not call a token spam for a missing price when prices could not be loaded at all', () => {
    expect(classifySpam({ symbol: 'JITOSOL', name: 'Jito SOL', usd: null }, null, false)).toEqual([])
  })
  it('is empty for a normal token', () => {
    expect(classifySpam({ symbol: 'USDC', name: 'USD Coin', usd: 5 }, 'green')).toEqual([])
  })
})

describe('dustFromLookalikes', () => {
  it('flags dust from a lookalike address', () => {
    expect(dustFromLookalikes([{ from: FAKE, lamports: 1 }], [KNOWN])).toEqual([{ from: FAKE, looksLike: KNOWN }])
  })
  it('ignores bigger transfers and real contacts', () => {
    expect(
      dustFromLookalikes(
        [
          { from: FAKE, lamports: 2_000_000 },
          { from: KNOWN, lamports: 1 },
        ],
        [KNOWN],
      ),
    ).toEqual([])
  })
})
