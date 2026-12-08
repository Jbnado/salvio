import { getLocale } from './i18n'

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
  if (Math.abs(n) < 1) {
    // three significant digits, so a $0.0146 token is not shown as $0.01
    return (
      unit +
      Number(n.toPrecision(3)).toLocaleString(display.locale, {
        minimumFractionDigits: display.decimals,
        maximumFractionDigits: 20,
      })
    )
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

/** Percents, token amounts and counts follow the app language (money follows the currency, above). */
const numberLocale = () => (getLocale() === 'pt' ? 'pt-BR' : 'en-US')

export function formatPct(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—'
  const r = Math.round(n * 10) / 10
  if (r === 0) return (0).toLocaleString(numberLocale(), { minimumFractionDigits: 1 }) + '%'
  const s = r.toLocaleString(numberLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return (r > 0 ? '+' : '') + s + '%'
}

/** A share of something, unsigned: "10,4%". */
export function formatShare(n: number): string {
  return n.toLocaleString(numberLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'
}

export function formatSol(n: number): string {
  return `${Number(n.toFixed(6)).toLocaleString(numberLocale(), { maximumFractionDigits: 6 })} SOL`
}

export function formatAmount(n: number): string {
  return Number(n.toPrecision(6)).toLocaleString(numberLocale(), { maximumFractionDigits: 6 })
}

export function formatCount(n: number): string {
  return n.toLocaleString(numberLocale())
}

/** Keeps the first and last 4 chars: exactly what address poisoning imitates, so the full address is shown elsewhere. */
export const shortAddress = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`
