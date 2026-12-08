import { UpstreamError } from './cache'
import type { CgExchangeRates, GtOhlcv, GtPoolAttrs, GtPoolList, GtTokenAttrs, GtTokenPools } from './cgTypes'
import { cgGet, num } from './coingecko'

/** Fiat currencies the app lets people pick. */
export const FIAT = ['usd', 'brl', 'eur', 'gbp', 'mxn', 'ars', 'inr', 'jpy', 'cad', 'aud'] as const

export async function fetchFx(apiKey: string) {
  const { rates } = await cgGet<CgExchangeRates>('/exchange_rates', apiKey)
  const usd = num(rates?.usd?.value)
  if (!usd) throw new UpstreamError(502)
  const out: Record<string, { unit: string; perUsd: number }> = {}
  for (const code of FIAT) {
    const r = rates?.[code]
    const v = num(r?.value)
    if (r?.type === 'fiat' && v)
      out[code] = { unit: r.unit ?? code.toUpperCase(), perUsd: code === 'usd' ? 1 : v / usd }
  }
  return { rates: out }
}

const SOLANA = 'solana_'
const NOT_A_LAUNCH = new Set([
  'So11111111111111111111111111111111111111112', // SOL
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
])

const image = (u: unknown) => (typeof u === 'string' && u && u !== 'missing.png' ? u : null)

/** A Solana pool with its base token joined in from `included`. */
type JoinedPool = { a: GtPoolAttrs; base: GtTokenAttrs; mint: string }

function solanaPools(json: GtPoolList): JoinedPool[] {
  const tokens = new Map((json?.included ?? []).map((t) => [t.id, t.attributes ?? {}]))
  return (json?.data ?? [])
    .filter((p) => typeof p?.id === 'string' && p.id.startsWith(SOLANA))
    .map((p) => {
      const baseId = p.relationships?.base_token?.data?.id ?? ''
      return { a: p.attributes ?? {}, base: tokens.get(baseId) ?? {}, mint: baseId.slice(SOLANA.length) }
    })
    .filter((p) => p.mint)
}

const tokenOf = (p: JoinedPool) => ({
  address: p.mint,
  symbol: p.base.symbol ?? '',
  name: p.base.name ?? '',
  imageUrl: image(p.base.image_url),
  priceUsd: num(p.a.base_token_price_usd),
  liquidityUsd: num(p.a.reserve_in_usd),
  change24hPct: num(p.a.price_change_percentage?.h24),
  createdAt: p.a.pool_created_at ?? null,
})

/** One entry per token: the deepest pool decides the numbers. */
function deepestPerToken(pools: JoinedPool[]) {
  const best = new Map<string, JoinedPool>()
  for (const p of pools) {
    const cur = best.get(p.mint)
    if (!cur || (num(p.a.reserve_in_usd) ?? 0) > (num(cur.a.reserve_in_usd) ?? 0)) best.set(p.mint, p)
  }
  return [...best.values()].map(tokenOf)
}

export async function searchTokens(query: string, apiKey: string) {
  const json = await cgGet<GtPoolList>(
    `/onchain/search/pools?query=${encodeURIComponent(query)}&include=base_token`,
    apiKey,
  )
  return { tokens: deepestPerToken(solanaPools(json)) }
}

/** Most searched on GeckoTerminal (all chains, so few are Solana), topped up with Solana's trending pools. */
export async function fetchTrending(apiKey: string) {
  const [searched, trading] = await Promise.all([
    cgGet<GtPoolList>('/onchain/pools/trending_search?pools=10&include=base_token', apiKey),
    cgGet<GtPoolList>('/onchain/networks/solana/trending_pools?include=base_token', apiKey),
  ])
  const tokens = deepestPerToken(solanaPools(searched))
  const seen = new Set(tokens.map((t) => t.address))
  for (const t of solanaPools(trading).map(tokenOf)) {
    if (seen.has(t.address) || NOT_A_LAUNCH.has(t.address)) continue
    seen.add(t.address)
    tokens.push(t)
  }
  return { tokens: tokens.slice(0, 10) }
}

export async function fetchRadar(apiKey: string) {
  const json = await cgGet<GtPoolList>(
    '/onchain/networks/solana/new_pools?include=base_token&include_gt_community_data=true',
    apiKey,
  )
  const seen = new Set<string>()
  const tokens = []
  for (const p of solanaPools(json)) {
    if (NOT_A_LAUNCH.has(p.mint) || seen.has(p.mint)) continue
    seen.add(p.mint)
    tokens.push({
      address: p.mint,
      symbol: p.base.symbol ?? '',
      name: p.base.name ?? '',
      imageUrl: image(p.base.image_url),
      poolAddress: p.a.address ?? '',
      createdAt: p.a.pool_created_at ?? null,
      priceUsd: num(p.a.base_token_price_usd),
      liquidityUsd: num(p.a.reserve_in_usd),
      fdvUsd: num(p.a.fdv_usd),
      change1hPct: num(p.a.price_change_percentage?.h1),
      buys1h: num(p.a.transactions?.h1?.buys),
      sells1h: num(p.a.transactions?.h1?.sells),
      susReports: num(p.a.community_sus_report),
    })
  }
  return { tokens }
}

export const CHART_RANGES = {
  '1d': 'minute?aggregate=15&limit=96',
  '7d': 'hour?aggregate=4&limit=42',
  '30d': 'hour?aggregate=12&limit=60',
  '1y': 'day?aggregate=1&limit=365',
} as const
export type ChartRange = keyof typeof CHART_RANGES
export const isChartRange = (r: string): r is ChartRange => r in CHART_RANGES

export async function fetchChart(address: string, range: ChartRange, apiKey: string) {
  const pools = await cgGet<GtTokenPools>(`/onchain/networks/solana/tokens/${address}/pools`, apiKey)
  let top: string | null = null
  let createdAt: string | null = null
  let reserve = -1
  for (const p of pools?.data ?? []) {
    const r = num(p?.attributes?.reserve_in_usd) ?? 0
    if (p?.attributes?.address && r > reserve) {
      ;[top, reserve] = [p.attributes.address, r]
      createdAt = p.attributes.pool_created_at ?? null
    }
  }
  if (!top) throw new UpstreamError(404)
  const json = await cgGet<GtOhlcv>(`/onchain/networks/solana/pools/${top}/ohlcv/${CHART_RANGES[range]}`, apiKey)
  const list = json?.data?.attributes?.ohlcv_list ?? []
  const points = list
    .map((row) => ({ t: num(row[0]), usd: num(row[4]) }))
    .filter((p): p is { t: number; usd: number } => p.t !== null && p.usd !== null)
    .sort((x, y) => x.t - y.t)
  // A pool younger than the range has no history before its launch: the app says "since launch" instead.
  return { points, createdAt }
}

/** A riser only counts with at least this much money in its pool: thinner pools are where pumps and rugs live. */
export const GAINER_MIN_LIQUIDITY_USD = 500_000

/** The five biggest 24h risers among Solana's busiest pools: tokens people really trade, not a fresh pump. */
export async function fetchGainers(apiKey: string) {
  const pages = await Promise.all(
    [1, 2].map((page) =>
      cgGet<GtPoolList>(
        `/onchain/networks/solana/pools?sort=h24_volume_usd_desc&include=base_token&page=${page}`,
        apiKey,
      ),
    ),
  )
  const tokens = deepestPerToken(pages.flatMap(solanaPools))
    .filter((t) => !NOT_A_LAUNCH.has(t.address))
    .filter((t) => (t.liquidityUsd ?? 0) >= GAINER_MIN_LIQUIDITY_USD && (t.change24hPct ?? 0) > 0)
    .sort((x, y) => y.change24hPct! - x.change24hPct!)
    .slice(0, 5)
  return { tokens }
}
