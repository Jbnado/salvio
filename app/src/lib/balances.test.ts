import { mergeBalances, SOL_MINT } from './balances'
import type { TokenSnapshot } from './types'

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const snap = (
  address: string,
  symbol: string,
  priceUsd: number | null,
  change24hPct: number | null = 1,
): TokenSnapshot => ({
  address,
  symbol,
  name: symbol,
  imageUrl: null,
  priceUsd,
  change24hPct,
})

describe('mergeBalances', () => {
  it('merges and sorts by usd desc', () => {
    const h = mergeBalances(
      [
        { mint: USDC, uiAmount: 5 },
        { mint: BONK, uiAmount: 1_000_000 },
      ],
      0,
      [snap(USDC, 'USDC', 1), snap(BONK, 'BONK', 0.00002)],
    )
    expect(h.map((x) => [x.symbol, x.usd])).toEqual([
      ['BONK', 20],
      ['USDC', 5],
    ])
  })

  it('puts null price last', () => {
    const UNKNOWN = '11111111111111111111111111111112'
    const h = mergeBalances(
      [
        { mint: UNKNOWN, uiAmount: 3 },
        { mint: USDC, uiAmount: 1 },
      ],
      0,
      [snap(USDC, 'USDC', 1)],
    )
    expect(h.map((x) => x.mint)).toEqual([USDC, UNKNOWN])
    expect(h[1]).toMatchObject({ usd: null, change24hPct: null, amount: 3 })
  })

  it('includes SOL from lamports', () => {
    const h = mergeBalances([], 1_500_000_000, [snap(SOL_MINT, 'SOL', 100, -2)])
    expect(h).toEqual([{ mint: SOL_MINT, symbol: 'SOL', imageUrl: null, amount: 1.5, usd: 150, change24hPct: -2 }])
  })

  it('adds up several accounts of the same mint into one holding', () => {
    const h = mergeBalances(
      [
        { mint: USDC, uiAmount: 2 },
        { mint: USDC, uiAmount: 3 },
      ],
      0,
      [snap(USDC, 'USDC', 1)],
    )
    expect(h).toEqual([{ mint: USDC, symbol: 'USDC', imageUrl: null, amount: 5, usd: 5, change24hPct: 1 }])
  })

  it("keeps the token's logo from its snapshot", () => {
    const logo = 'https://coin-images.coingecko.com/coins/images/6319/large/USDC.png'
    const h = mergeBalances([{ mint: USDC, uiAmount: 1 }], 0, [{ ...snap(USDC, 'USDC', 1), imageUrl: logo }])
    expect(h[0].imageUrl).toBe(logo)
  })

  it('skips zero-amount token accounts', () => {
    expect(mergeBalances([{ mint: USDC, uiAmount: 0 }], 0, [])).toEqual([])
  })
})
