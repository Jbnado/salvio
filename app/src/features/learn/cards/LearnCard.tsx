import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { StyleSheet } from 'react-native'
import { CoinGeckoAttribution } from '../../../components/CoinGeckoAttribution'
import { getHistory, getSwapCompare, getTokens } from '../../../lib/api'
import { compareRows, compareTakeaway } from '../../../lib/compare'
import { t } from '../../../lib/i18n'
import { formatAmount, formatPct } from '../../../lib/format'
import type { LearnWidget } from '../../../lib/lessonEngine'
import { inParts, lumpSum, timeMachineTakeaway } from '../../../lib/timeMachine'
import { Art } from '../../../ui/art/Art'
import type { ArtName } from '../../../ui/art/names'
import { Body, Button, Card, Row, Small } from '../../../ui/kit'
import { colors, font } from '../../../ui/theme'
import { useMoney } from '../../../state/currency'

export function LearnCard({
  textKey,
  tokenAddress,
  widget,
  art,
}: {
  textKey: string
  tokenAddress?: string
  widget?: LearnWidget
  art?: ArtName | null
}) {
  return (
    <>
      {art && <Art name={art} />}
      <Body style={styles.text}>{t(textKey)}</Body>
      {tokenAddress && <TokenPrice address={tokenAddress} />}
      {widget === 'dex_compare' && <DexCompare />}
      {widget === 'time_machine' && <TimeMachine />}
      {widget === 'quiz_link' && <Button label={t('quiz.open')} onPress={() => router.push('/learn/quiz')} />}
    </>
  )
}

const SOL_MINT = 'So11111111111111111111111111111111111111112'
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

/** 1 SOL → USDC on single DEXs against Jupiter's combined route (live mainnet quotes, nothing is traded). */
export function DexCompare() {
  const q = useQuery({
    queryKey: ['dex-compare'],
    queryFn: () => getSwapCompare({ inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '1000000000' }),
    staleTime: 60_000,
  })
  if (q.isLoading) return <Small>{t('common.loading')}</Small>
  if (!q.data) return <Small>{t('compare.error')}</Small>
  const rows = compareRows(q.data, 6)
  return (
    <Card>
      <Small>{t('compare.title')}</Small>
      {rows.dexes.map((d) => (
        <Row key={d.name} style={styles.between}>
          <Body>{d.name}</Body>
          <Body>
            {formatAmount(d.amount)} USDC
            {d.lessThanJupiter > 0 ? (
              <Small style={{ color: colors.danger }}>{`  −${formatAmount(d.lessThanJupiter)}`}</Small>
            ) : null}
          </Body>
        </Row>
      ))}
      <Row style={styles.between}>
        <Body style={styles.symbol}>{t('compare.jupiter')}</Body>
        <Body style={[styles.symbol, { color: colors.success }]}>{formatAmount(rows.jupiter)} USDC</Body>
      </Row>
      {rows.route ? <Small>{t('swap.route', { route: rows.route })}</Small> : null}
      <Body style={styles.take}>{(({ key, vars }) => t(key, vars))(compareTakeaway(rows))}</Body>
    </Card>
  )
}

const TM_COINS = [
  { id: 'solana', symbol: 'SOL' },
  { id: 'bonk', symbol: 'BONK' },
  { id: 'jupiter-exchange-solana', symbol: 'JUP' },
  { id: 'dogwifcoin', symbol: 'WIF' },
  { id: 'usd-coin', symbol: 'USDC' },
] as const
const TM_PERIODS = [
  { days: 30, key: 'tm.period.month', parts: 4 },
  { days: 365, key: 'tm.period.year', parts: 12 },
] as const
const TM_USD = 100

/** $100 put in a coin 30 days or a year ago, from CoinGecko's daily price history: the ride, not just the result. */
export function TimeMachine() {
  const { formatUsd } = useMoney()
  const [coin, setCoin] = useState<(typeof TM_COINS)[number]>(TM_COINS[0])
  const [period, setPeriod] = useState<(typeof TM_PERIODS)[number]>(TM_PERIODS[1])
  const q = useQuery({ queryKey: ['history', coin.id], queryFn: () => getHistory(coin.id), staleTime: 3_600_000 })
  const lump = q.data ? lumpSum(q.data, period.days, TM_USD) : null
  const parts = q.data ? inParts(q.data, period.days, TM_USD, period.parts) : null
  const take = lump ? timeMachineTakeaway(lump, parts, TM_USD) : null

  return (
    <Card>
      <Row style={styles.wrap}>
        {TM_COINS.map((c) => (
          <Button
            key={c.id}
            kind={c.id === coin.id ? 'primary' : 'secondary'}
            label={c.symbol}
            onPress={() => setCoin(c)}
            style={styles.chip}
          />
        ))}
      </Row>
      <Row style={styles.wrap}>
        {TM_PERIODS.map((p) => (
          <Button
            key={p.days}
            kind={p.days === period.days ? 'primary' : 'ghost'}
            label={t(p.key)}
            onPress={() => setPeriod(p)}
            style={styles.chip}
          />
        ))}
      </Row>
      <Small>{t(`tm.coin.${coin.symbol}`)}</Small>
      {q.isLoading && <Small>{t('common.loading')}</Small>}
      {q.isError && <Small>{t('tm.error')}</Small>}
      {lump && (
        <>
          <Body>{t('tm.lump', { usd: formatUsd(TM_USD), symbol: coin.symbol, period: t(period.key) })}</Body>
          <Body style={[styles.price, { color: lump.finalUsd >= TM_USD ? colors.success : colors.danger }]}>
            {formatUsd(lump.finalUsd)} ({formatPct(lump.changePct)})
          </Body>
          <Small>
            {t('tm.worst', { usd: formatUsd(lump.worstUsd), date: new Date(lump.worstMs).toLocaleDateString() })} ·{' '}
            {t('tm.best', { usd: formatUsd(lump.bestUsd) })}
          </Small>
          {parts && <Body>{t('tm.parts', { parts: period.parts, usd: formatUsd(parts.finalUsd) })}</Body>}
          {take?.dip && <Body style={styles.take}>{t(take.dip.key, take.dip.vars)}</Body>}
          {take?.parts && <Body style={styles.take}>{t(take.parts.key)}</Body>}
          <Small>{t('tm.lesson')}</Small>
        </>
      )}
      <CoinGeckoAttribution />
    </Card>
  )
}

/** Live price from CoinGecko for the lesson's example token. */
export function TokenPrice({ address }: { address: string }) {
  const { formatUsd } = useMoney()
  const q = useQuery({ queryKey: ['tokens', address], queryFn: () => getTokens([address]) })
  const token = q.data?.[0]
  if (q.isLoading) return <Small>{t('common.loading')}</Small>
  if (!token) return null
  const up = (token.change24hPct ?? 0) >= 0
  return (
    <Card>
      <Row style={styles.between}>
        <Body style={styles.symbol}>{token.symbol}</Body>
        <Body style={styles.price}>{formatUsd(token.priceUsd)}</Body>
      </Row>
      <Small style={{ color: up ? colors.success : colors.danger }}>
        {t('price.change24h', { change: formatPct(token.change24hPct) })}
      </Small>
      <CoinGeckoAttribution />
    </Card>
  )
}

const styles = StyleSheet.create({
  text: { fontSize: font.large, lineHeight: 28 },
  between: { justifyContent: 'space-between' },
  wrap: { flexWrap: 'wrap' },
  chip: { paddingHorizontal: 12, paddingVertical: 8 },
  symbol: { fontWeight: '800' },
  take: { fontWeight: '600' },
  price: { fontWeight: '800', fontSize: font.large },
})
