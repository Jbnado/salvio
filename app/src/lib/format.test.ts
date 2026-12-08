import { formatAmount, formatCount, formatPct, formatSol, formatUsd, formatUsdShort, shortAddress } from './format'
import { setLocale } from './i18n'

describe('format', () => {
  afterEach(() => setLocale('en'))

  it('formats usd for big and tiny prices', () => {
    expect(formatUsd(1234.5)).toBe('$1,234.50')
    expect(formatUsd(0.5)).toBe('$0.50')
    expect(formatUsd(0.00002134)).toBe('$0.00002134')
    // under a dollar, cents alone hide the price: $0.0146 is not $0.01
    expect(formatUsd(0.014637)).toBe('$0.0146')
    expect(formatUsd(0.2034)).toBe('$0.203')
    expect(formatUsd(null)).toBe('—')
  })
  it('shortens big amounts for tight spaces', () => {
    expect(formatUsdShort(950)).toBe('$950')
    expect(formatUsdShort(8130.4)).toBe('$8.1K')
    expect(formatUsdShort(2_400_000)).toBe('$2.4M')
    expect(formatUsdShort(null)).toBe('—')
  })
  it('formats signed percent', () => {
    expect(formatPct(3.456)).toBe('+3.5%')
    expect(formatPct(-12)).toBe('-12.0%')
    expect(formatPct(null)).toBe('—')
    // a change that rounds to zero has no sign
    expect(formatPct(-0.01)).toBe('0.0%')
    expect(formatPct(0.04)).toBe('0.0%')
  })
  it('formats SOL without trailing noise', () => {
    expect(formatSol(1.5)).toBe('1.5 SOL')
    expect(formatSol(0.0123456789)).toBe('0.012346 SOL')
  })
  it('writes percents, SOL amounts and counts the way the app language does', () => {
    setLocale('pt')
    expect(formatPct(20.24)).toBe('+20,2%')
    expect(formatPct(-55)).toBe('-55,0%')
    expect(formatSol(0.0123456789)).toBe('0,012346 SOL')
    expect(formatAmount(1234.5)).toBe('1.234,5')
    expect(formatCount(1015279)).toBe('1.015.279')
    setLocale('en')
    expect(formatPct(20.24)).toBe('+20.2%')
    expect(formatCount(1015279)).toBe('1,015,279')
  })
  it('shortens addresses keeping 4+4', () => {
    expect(shortAddress('GNP8LCKqJevCZMXaGYMqEC9FfzaNUgtToJv2yu9Vqsnp')).toBe('GNP8…qsnp')
  })
})
