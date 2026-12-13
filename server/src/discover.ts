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

/** How many of CoinGecko's ranked coins lead the search results. */
const SEARCH_COINS = 5

/**
 * Name search. CoinGecko's own ranked coins that live on Solana come first (the real USDC, not a look-alike whose pool
 * reports a fake reserve), then every other Solana token GeckoTerminal finds in pools, deepest pool per token.
 */
export async function searchTokens(query: string, apiKey: string, mints: Record<string, string>) {
  const q = encodeURIComponent(query)
  const [found, pools] = await Promise.all([
    cgGet<{ coins?: { id?: string }[] }>(`/search?query=${q}`, apiKey),
    cgGet<GtPoolList>(`/onchain/search/pools?query=${q}&include=base_token`, apiKey),
  ])
  const ids = (found?.coins ?? [])
    .map((c) => c.id)
    .filter((id): id is string => !!id && !!mints[id])
    .slice(0, SEARCH_COINS)
  const markets = ids.length
    ? await cgGet<CgMarketCoin[]>(
        `/coins/markets?vs_currency=usd&ids=${ids.join(',')}&price_change_percentage=24h`,
        apiKey,
      )
    : []
  const byId = new Map((markets ?? []).map((c) => [c.id, c]))
  const ranked = ids.flatMap((id) => {
    const c = byId.get(id)
    if (!c) return []
    return [
      {
        address: mints[id],
        symbol: (c.symbol ?? '').toUpperCase(),
        name: c.name ?? '',
        imageUrl: image(c.image),
        priceUsd: num(c.current_price),
        liquidityUsd: null,
        change24hPct: num(c.price_change_percentage_24h),
      },
    ]
  })
  const seen = new Set(ranked.map((t) => t.address))
  return { tokens: [...ranked, ...deepestPerToken(solanaPools(pools)).filter((t) => !seen.has(t.address))] }
}

/** Floors for the trending list: enough liquidity to trade out of, and a pool that has survived its first day. */
export const TRENDING_MIN_LIQUIDITY_USD = 50_000
export const TRENDING_MIN_POOL_AGE_HOURS = 24

/**
 * What is trending on Solana in the last 6 hours, screened by CoinGecko's megafilter so a beginner never opens the
 * list to minutes-old pools. One entry per token (its deepest pool), in trending order; tokens with no price are
 * dropped. Trending still does not mean safe: each token opens its own risk check.
 */
export async function fetchTrending(apiKey: string) {
  const json = await cgGet<GtPoolList>(
    `/onchain/pools/megafilter?networks=solana&sort=h6_trending&reserve_in_usd_min=${TRENDING_MIN_LIQUIDITY_USD}` +
      `&pool_created_hour_min=${TRENDING_MIN_POOL_AGE_HOURS}&include=base_token&page=1`,
    apiKey,
  )
  const tokens = deepestPerToken(solanaPools(json)).filter((t) => !NOT_A_LAUNCH.has(t.address) && t.priceUsd !== null)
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

/** Issued tokens whose price is pinned to something else: their "rise" is noise. */
const PEGGED = new Set([
  ...NOT_A_LAUNCH,
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo', // PYUSD
  'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn', // jitoSOL
  'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', // mSOL
  'jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v', // JupSOL
  'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1', // bSOL
])
/** Below this market cap a coin is too small to call "established". */
export const GAINER_MIN_MARKET_CAP_USD = 50_000_000

type CgListCoin = { id?: string; platforms?: Record<string, string | null> }
type CgMarketCoin = {
  id?: string
  symbol?: string
  name?: string
  image?: string
  current_price?: number | null
  market_cap?: number | null
  price_change_percentage_24h?: number | null
}

/** CoinGecko coin id → Solana mint, for every coin that lives on Solana. Changes slowly: cache it for a day. */
export async function fetchSolanaMints(apiKey: string) {
  const list = await cgGet<CgListCoin[]>('/coins/list?include_platform=true', apiKey)
  const mints: Record<string, string> = {}
  for (const c of list ?? []) {
    const m = c.platforms?.solana
    if (c.id && m) mints[c.id] = m
  }
  return { mints }
}

/**
 * The five biggest 24h movers among established Solana coins (CoinGecko's Solana ecosystem, by volume, above a market
 * cap floor). Fresh pumps never make it in; on a red day the list still shows the five best, so it is never blank.
 */
export async function fetchGainers(apiKey: string, mints: Record<string, string>) {
  const coins = await cgGet<CgMarketCoin[]>(
    '/coins/markets?vs_currency=usd&category=solana-ecosystem&order=volume_desc&per_page=100&page=1&price_change_percentage=24h',
    apiKey,
  )
  const tokens = (coins ?? [])
    .map((c) => ({ c, mint: c.id ? mints[c.id] : undefined, change: num(c.price_change_percentage_24h) }))
    .filter(({ c, mint, change }) => mint && !PEGGED.has(mint) && change !== null)
    .filter(({ c }) => (num(c.market_cap) ?? 0) >= GAINER_MIN_MARKET_CAP_USD)
    .filter(({ c }) => Math.abs((num(c.current_price) ?? 0) - 1) > 0.02) // dollar stablecoins we do not list by mint
    .sort((x, y) => y.change! - x.change!)
    .slice(0, 5)
    .map(({ c, mint, change }) => ({
      address: mint!,
      symbol: (c.symbol ?? '').toUpperCase(),
      name: c.name ?? '',
      imageUrl: image(c.image),
      priceUsd: num(c.current_price),
      liquidityUsd: null,
      change24hPct: change,
    }))
  return { tokens }
}
