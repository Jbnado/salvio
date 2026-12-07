import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { getRisk, getSignals } from '../../lib/api'
import type { Holding } from '../../lib/balances'
import { t } from '../../lib/i18n'
import { loadWatchlist } from '../../lib/watchlist'
import { checkHoldings, pickWatched, watchTargets } from '../../lib/watchdog'
import { Body, Card, Perforation, Small } from '../../ui/kit'
import { colors, space } from '../../ui/theme'
import { getTokensChunked } from './walletData'

const deps = {
  fetchSignals: getSignals,
  fetchLiquidity: async (mint: string) => (await getRisk(mint))?.liquidityUsd ?? null,
  getItem: (k: string) => AsyncStorage.getItem(k),
  setItem: (k: string, v: string) => AsyncStorage.setItem(k, v),
}

/** The wallet watchdog on screen: the same check the daily job runs, so the person sees why a warning came. */
export function WatchdogCard({ holdings }: { holdings: Holding[] }) {
  const holdsSomething = pickWatched(holdings).length > 0
  // Only needed when the wallet has nothing to watch: then the watchdog looks at the watchlist.
  const list = useQuery({
    queryKey: ['watchdog-list'],
    queryFn: async () => getTokensChunked(await loadWatchlist()),
    enabled: !holdsSomething,
    staleTime: 600_000,
  })
  const targets = watchTargets(holdings, list.data ?? [])
  const q = useQuery({
    queryKey: ['watchdog', targets.tokens.map((h) => h.mint).join(',')],
    queryFn: () => checkHoldings(targets.tokens, deps),
    enabled: targets.tokens.length > 0,
    staleTime: 600_000,
  })
  const loading = list.isLoading || (q.isLoading && targets.tokens.length > 0)
  const flagged = q.data?.filter((r) => r.reasons.length > 0) ?? []

  return (
    <Card>
      <View style={styles.head}>
        <MaterialIcons name="visibility" size={24} color={colors.primary} />
        <View style={styles.flex}>
          <Body style={styles.bold}>{t('watch.title')}</Body>
          <Small>{t('watch.subtitle')}</Small>
        </View>
      </View>
      <Perforation />
      {loading && <ActivityIndicator color={colors.primary} />}
      {!loading && targets.tokens.length === 0 && <Body muted>{t('watch.nothing')}</Body>}
      {targets.source === 'watchlist' && targets.tokens.length > 0 && <Small>{t('watch.fromWatchlist')}</Small>}
      {q.data && flagged.length === 0 && (
        <View style={styles.row}>
          <MaterialIcons name="check-circle-outline" size={20} color={colors.success} />
          <Body style={styles.flex}>
            {t('watch.calm', { count: q.data.length, symbols: q.data.map((r) => r.symbol).join(', ') })}
          </Body>
        </View>
      )}
      {flagged.map((r) => (
        <Pressable
          key={r.mint}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/scan', params: { address: r.mint } })}
          style={({ pressed }) => [styles.alert, pressed && styles.pressed]}
        >
          <MaterialIcons name="warning-amber" size={20} color={colors.warning} />
          <View style={styles.flex}>
            <Body style={styles.bold}>{r.symbol}</Body>
            {r.reasons.map((reason) => (
              <Small key={reason}>{t(`watch.reason.${reason}`, { symbol: r.symbol })}</Small>
            ))}
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.textSubtle} />
        </Pressable>
      ))}
    </Card>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  alert: { flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingVertical: space.sm },
  pressed: { opacity: 0.7 },
})
