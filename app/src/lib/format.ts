export type DisplayCurrency = { unit: string; perUsd: number; locale: string; decimals: number }
let display: DisplayCurrency = { unit: '$', perUsd: 1, locale: 'en-US', decimals: 2 }

/** Set from the currency picked in Settings (see currency.ts). */
export function setDisplayCurrency(d: DisplayCurrency) {
  display = d
}

/** Formats an amount that is in USD, shown in the person's currency. */
export function formatUsd(usd: number | null | undefined): string {
  if (usd === null || usd === undefined) return '—'
  const n = usd * display.perUsd
  const unit = display.unit.length > 1 ? `${display.unit} ` : display.unit
  if (n !== 0 && Math.abs(n) < 0.01) {
    return unit + Number(n.toPrecision(4)).toLocaleString(display.locale, { maximumFractionDigits: 20 })
  }
  return (
    unit +
    n.toLocaleString(display.locale, {
      minimumFractionDigits: display.decimals,
      maximumFractionDigits: display.decimals,
    })
  )
}

/** Like formatUsd but short for tight rows: $950, $8.1K, $2.4M. */
export function formatUsdShort(usd: number | null | undefined): string {
  if (usd === null || usd === undefined) return '—'
  const n = usd * display.perUsd
  const unit = display.unit.length > 1 ? `${display.unit} ` : display.unit
  const [v, s] =
    Math.abs(n) >= 1e9
      ? [n / 1e9, 'B']
      : Math.abs(n) >= 1e6
        ? [n / 1e6, 'M']
        : Math.abs(n) >= 1e3
          ? [n / 1e3, 'K']
          : [n, '']
  return unit + v.toLocaleString(display.locale, { maximumFractionDigits: s ? 1 : 0 }) + s
}

export function formatPct(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  return (n >= 0 ? '+' : '') + n.toFixed(1) + '%'
}

export function formatSol(n: number): string {
  return `${Number(n.toFixed(6))} SOL`
}

export function formatAmount(n: number): string {
  return Number(n.toPrecision(6)).toLocaleString('en-US', { maximumFractionDigits: 6 })
}

/** Keeps the first and last 4 chars: exactly what address poisoning imitates, so the full address is shown elsewhere. */
export const shortAddress = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`
