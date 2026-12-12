import type { Holding } from '../lib/balances'
import { formatPct } from '../lib/format'
import { bigMoves, dailyMessage, type PortfolioSummary, summarize } from '../lib/portfolio'
import type { TokenSignals } from '../lib/signals'
import type { TokenSnapshot } from '../lib/types'
import { checkHoldings, watchNotification, watchTargets } from '../lib/watchdog'

export const OWNER_KEY = 'owner:mainnet'
export const SUMMARY_KEY = 'widget:summary'
const DAILY_KEY = 'daily:lastSent'
const ALERTS_KEY = 'alerts:last'
export const WATCH_LAST_KEY = 'watch:last'
const WATCH_SENT_KEY = 'watch:sent'
const DAILY_HOUR = 9

export type LocalNotification = {
  titleKey: string
  bodyKey: string
  vars: Record<string, string | number>
  url: string
}

/** What the system shows. Every notification here carries CoinGecko data, so each one credits it in the subtitle. */
export function notificationContent(
  n: LocalNotification,
  translate: (key: string, vars?: Record<string, string | number>) => string,
) {
  return {
    title: translate(n.titleKey, n.vars),
    body: translate(n.bodyKey, n.vars),
    subtitle: translate('attribution.coingecko'),
    data: { url: n.url },
  }
}

/** Everything with side effects is injected so the schedule logic is testable and the same code runs in the app and in the background task. */
export type DailyDeps = {
  now(): Date
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  loadWatchlist(): Promise<string[]>
  fetchWatch(mints: string[]): Promise<TokenSnapshot[]>
  fetchHoldings(owner: string): Promise<Holding[]>
  fetchSignals(mint: string): Promise<TokenSignals | null>
  fetchLiquidity(mint: string): Promise<number | null>
  notify(n: LocalNotification): Promise<void>
  updateWidget(s: PortfolioSummary): Promise<void>
}

export const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function isDailyDue(lastSent: string | null, now: Date): boolean {
  return now.getHours() >= DAILY_HOUR && lastSent !== localDay(now)
}

export async function runDaily(deps: DailyDeps): Promise<void> {
  try {
    const now = deps.now()
    const today = localDay(now)
    const watch = await deps.fetchWatch(await deps.loadWatchlist())
    const owner = await deps.getItem(OWNER_KEY)
    const holdings = owner ? await deps.fetchHoldings(owner).catch(() => [] as Holding[]) : []
    const summary = summarize(holdings, watch)

    await deps.setItem(SUMMARY_KEY, JSON.stringify(summary))
    await deps.updateWidget(summary)

    if (isDailyDue(await deps.getItem(DAILY_KEY), now)) {
      const m = dailyMessage(summary)
      await deps.notify({
        titleKey: m.titleKey,
        bodyKey: summary.source === 'wallet' ? 'daily.wallet.body' : 'daily.watchlist.body',
        vars: m.bodyVars,
        url: 'salvio://wallet',
      })
      await deps.setItem(DAILY_KEY, today)
    }

    const alerted: Record<string, string> = JSON.parse((await deps.getItem(ALERTS_KEY)) ?? '{}')
    for (const mint of bigMoves(watch, alerted, today)) {
      const tk = watch.find((w) => w.address === mint)!
      await deps.notify({
        titleKey: 'alert.bigMove.title',
        bodyKey: 'alert.bigMove.body',
        vars: { symbol: tk.symbol, change: formatPct(tk.change24hPct) },
        url: `salvio://scan?address=${mint}`,
      })
      alerted[mint] = today
    }
    await deps.setItem(ALERTS_KEY, JSON.stringify(alerted))

    const targets = watchTargets(holdings, watch)
    if (targets.tokens.length > 0) {
      const results = await checkHoldings(targets.tokens, deps)
      await deps.setItem(WATCH_LAST_KEY, JSON.stringify({ at: now.toISOString(), source: targets.source, results }))
      const n = watchNotification(results)
      if (n && (await deps.getItem(WATCH_SENT_KEY)) !== today) {
        await deps.notify(n)
        await deps.setItem(WATCH_SENT_KEY, today)
      }
    }
  } catch {
    // Background work must never crash: no network now means we try again next run.
  }
}
