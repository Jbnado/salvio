import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import { PriceChart } from '../../components/PriceChart'
import { RiskLight } from '../../components/RiskLight'
import { getRisk, getSignals } from '../../lib/api'
import { buyOffer } from '../../lib/gates'
import { buzz, buzzForRisk } from '../../lib/haptics'
import { t, useLocale } from '../../lib/i18n'
import { scoreRisk } from '../../lib/risk'
import { loadWatchlist, toggleWatch } from '../../lib/watchlist'
import { describeSignals, type Tone } from '../../lib/signals'
import { useMoney } from '../../state/currency'
import { Banner, Body, Button, Card, Mono, Perforation, Small } from '../../ui/kit'
import { colors, family, space } from '../../ui/theme'

/** Everything about one token: the risk light first, then a one-tap buy, the price and what the market is doing. */
export function TokenReport({ address }: { address: string }) {
  useLocale()
  const q = useQuery({ queryKey: ['risk', address], queryFn: () => getRisk(address), staleTime: 300_000 })
  const level = q.isSuccess ? scoreRisk(q.data ?? null).level : null
  useEffect(() => {
    if (level) buzz(buzzForRisk(level))
  }, [level, address])
  if (q.isLoading) return <ActivityIndicator size="large" color={colors.primary} />
  if (q.isError) return <Banner tone="danger">{t('scanner.unavailable')}</Banner>
  const token = q.data ?? null
  const risk = scoreRisk(token)
  return (
    <View style={styles.result}>
      <View>
        <Text style={styles.tokenName}>{token ? `${token.name} (${token.symbol})` : t('scanner.unknownToken')}</Text>
        <Mono style={styles.address}>{address}</Mono>
      </View>
      <RiskLight level={risk.level} reasons={risk.reasons} />
      {token &&
        (buyOffer(address, risk.level) ? (
          <Button
            label={t('scanner.buy', { symbol: token.symbol })}
            icon={<MaterialIcons name="shopping-cart" size={20} color={colors.onPrimary} />}
            onPress={() => router.push({ pathname: '/wallet/swap', params: { mint: address } })}
          />
        ) : (
          risk.level === 'red' && <Small>{t('scanner.noBuyRed')}</Small>
        ))}
      {token && <FollowButton address={address} />}
      {token && <PriceChart address={address} />}
      {token && <LiveSignals address={address} />}
      <Small>{t('scanner.disclaimer')}</Small>
      <CoinGeckoAttribution />
    </View>
  )
}

/** Follows the token in the watchlist, which feeds the home widget and the daily and big-move notifications. */
function FollowButton({ address }: { address: string }) {
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['watchlist'], queryFn: loadWatchlist })
  const following = !!list.data?.includes(address)
  return (
    <Button
      kind="secondary"
      label={t(following ? 'scanner.following' : 'scanner.follow')}
      icon={<MaterialIcons name={following ? 'bookmark' : 'bookmark-border'} size={20} color={colors.primary} />}
      disabled={!list.data}
      onPress={async () => {
        await toggleWatch(address)
        await qc.invalidateQueries({ queryKey: ['watchlist'] })
        await qc.invalidateQueries({ queryKey: ['watchlist-prices'] })
      }}
    />
  )
}

const TONE: Record<Tone, string> = { good: colors.success, neutral: colors.textSubtle, bad: colors.danger }
const TONE_ICON = { good: 'trending-up', neutral: 'trending-flat', bad: 'trending-down' } as const

/** What the market is doing with this token right now: holders coming or going, one big wallet, big trades. */
function LiveSignals({ address }: { address: string }) {
  useMoney() // the signal lines quote amounts in the chosen currency
  const q = useQuery({ queryKey: ['signals', address], queryFn: () => getSignals(address), staleTime: 600_000 })
  if (q.isLoading) return <ActivityIndicator color={colors.primary} />
  const lines = q.data ? describeSignals(q.data) : []
  if (!lines.length) return null
  return (
    <Card>
      <Body style={styles.signalsTitle}>{t('signals.title')}</Body>
      <Perforation />
      {lines.map((l) => (
        <View key={l.key} style={styles.signalRow}>
          <MaterialIcons name={TONE_ICON[l.tone]} size={20} color={TONE[l.tone]} />
          <Body style={styles.signalText}>{t(l.key, l.vars)}</Body>
        </View>
      ))}
    </Card>
  )
}

const styles = StyleSheet.create({
  result: { gap: space.md },
  tokenName: { fontSize: 22, fontFamily: family.black, color: colors.text, letterSpacing: -0.3 },
  address: { fontSize: 12, color: colors.textSubtle, marginTop: 2 },
  signalsTitle: { fontWeight: '700' },
  signalRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  signalText: { flex: 1, fontSize: 15, lineHeight: 21 },
})
