import { isValidSolanaAddress } from './address'
import { RED_LIQUIDITY_USD, type RiskLevel, type RiskReason } from './risk'
import type { ChartRange } from './api'

/** What the scanner box holds: an address to check, a name to search, or nothing yet. */
export function classifyQuery(raw: string): 'address' | 'name' | 'empty' {
  const q = raw.trim()
  if (isValidSolanaAddress(q)) return 'address'
  return q.length >= 2 ? 'name' : 'empty'
}

/** What the Check/Search button does with what is typed. */
export function submitAction(raw: string): 'check' | 'search' | 'too_short' | 'nothing' {
  const k = classifyQuery(raw)
  if (k === 'address') return 'check'
  if (k === 'name') return 'search'
  return raw.trim() ? 'too_short' : 'nothing'
}

export type LaunchInput = {
  liquidityUsd: number | null
  susReports: number | null
  buys1h: number | null
  sells1h: number | null
}

/**
 * A first look at a token launched minutes ago, from its pool alone. It is never green: who holds it and
 * whether the creator can still mint are only known after the full check (tap the token).
 */
export function launchCheck(t: LaunchInput): { level: RiskLevel; reasons: RiskReason[] } {
  const reasons: RiskReason[] = ['new_pool']
  let red = false
  if (t.liquidityUsd === null || t.liquidityUsd < RED_LIQUIDITY_USD) {
    reasons.push('very_low_liquidity')
    red = true
  }
  if ((t.susReports ?? 0) > 0) {
    reasons.push('reported')
    red = true
  }
  if (t.buys1h !== null && t.sells1h !== null && t.sells1h > 2 * Math.max(t.buys1h, 1)) reasons.push('dumping')
  return { level: red ? 'red' : 'yellow', reasons }
}

export function sinceLabel(iso: string | null, now = Date.now()): { n: number; unit: 'min' | 'h' | 'd' } | null {
  const at = iso ? Date.parse(iso) : NaN
  if (!Number.isFinite(at)) return null
  const min = Math.max(0, Math.floor((now - at) / 60_000))
  if (min < 60) return { n: min, unit: 'min' }
  if (min < 48 * 60) return { n: Math.floor(min / 60), unit: 'h' }
  return { n: Math.floor(min / 1440), unit: 'd' }
}

const DAY_MS = 86_400_000
const RANGE_MS: Record<ChartRange, number> = { '1d': DAY_MS, '7d': 7 * DAY_MS, '30d': 30 * DAY_MS, '1y': 365 * DAY_MS }

function ageMs(iso: string | null, now: number): number | null {
  const at = iso ? Date.parse(iso) : NaN
  return Number.isFinite(at) ? now - at : null
}

/** A pool under a day old: its "24h" change is really the change since launch. */
export function isNewToken(createdAt: string | null, now = Date.now()): boolean {
  const age = ageMs(createdAt, now)
  return age !== null && age < DAY_MS
}

/** The pool launched inside the chart's range, so the chart's change runs from launch, not from the range start. */
export function chartSinceLaunch(createdAt: string | null, range: ChartRange, now = Date.now()): boolean {
  const age = ageMs(createdAt, now)
  return age !== null && age < RANGE_MS[range]
}
