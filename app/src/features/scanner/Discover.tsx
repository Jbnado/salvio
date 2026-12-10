import { useQuery } from '@tanstack/react-query'
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import { RiskLight } from '../../components/RiskLight'
import { getRadar, getTrending, searchTokens, type FoundToken, type LaunchedToken } from '../../lib/api'
import { isNewToken, launchCheck, sinceLabel } from '../../lib/discover'
import { formatPct } from '../../lib/format'
import { t } from '../../lib/i18n'
import { Body, Card, Perforation, Small } from '../../ui/kit'
import { colors, family, radius, space } from '../../ui/theme'
import { useMoney } from '../../state/currency'

type Pick = (address: string) => void

/** Name search results: one row per Solana token, deepest pool first. */
export function SearchResults({ query, onPick }: { query: string; onPick: Pick }) {
  const q = useQuery({
    queryKey: ['search', query.trim().toLowerCase()],
    queryFn: () => searchTokens(query),
    staleTime: 600_000,
  })
  return (
    <>
      <Section title={t('discover.results')} loading={q.isLoading} failed={q.isError}>
        {q.data?.length === 0 && <Body muted>{t('discover.none')}</Body>}
        {q.data?.map((tk) => (
          <MarketRow key={tk.address} token={tk} onPress={() => onPick(tk.address)} />
        ))}
      </Section>
      <CoinGeckoAttribution />
    </>
  )
}

/** What to look at before typing anything: most searched tokens and the ones launched minutes ago. */
export function DiscoverHome({ onPick }: { onPick: Pick }) {
  const trending = useQuery({ queryKey: ['trending'], queryFn: getTrending, staleTime: 300_000 })
  const radar = useQuery({ queryKey: ['radar'], queryFn: getRadar, staleTime: 120_000 })
  return (
    <>
      <Section
        title={t('discover.trending.title')}
        body={t('discover.trending.body')}
        loading={trending.isLoading}
        failed={trending.isError}
      >
        {trending.data?.slice(0, 6).map((tk) => (
          <MarketRow key={tk.address} token={tk} onPress={() => onPick(tk.address)} />
        ))}
      </Section>
      <Section
        title={t('discover.radar.title')}
        body={t('discover.radar.body')}
        loading={radar.isLoading}
        failed={radar.isError}
      >
        {radar.data?.slice(0, 8).map((tk) => (
          <LaunchRow key={tk.address} token={tk} onPress={() => onPick(tk.address)} />
        ))}
      </Section>
      <CoinGeckoAttribution />
    </>
  )
}

function Section({
  title,
  body,
  loading,
  failed,
  children,
}: {
  title: string
  body?: string
  loading: boolean
  failed: boolean
  children?: React.ReactNode
}) {
  return (
    <Card>
      <Body style={styles.sectionTitle}>{title}</Body>
      {body && <Small>{body}</Small>}
      <Perforation />
      {loading && <ActivityIndicator color={colors.primary} />}
      {failed && <Body muted>{t('discover.unavailable')}</Body>}
      {children}
    </Card>
  )
}

/** The first letter sits under the logo, so a logo that fails to load still leaves something to recognize. */
function Logo({ uri, symbol }: { uri: string | null; symbol: string }) {
  return (
    <View style={[styles.logo, styles.logoBlank]}>
      <Text style={styles.logoLetter}>{initial(symbol)}</Text>
      {uri && <Image source={{ uri }} style={[styles.logoImg, StyleSheet.absoluteFill]} />}
    </View>
  )
}

const initial = (symbol: string) => {
  const chars = Array.from(symbol) // whole emoji, not half of one
  return (chars.find((c) => /[A-Za-z0-9]/.test(c)) ?? chars[0] ?? '?').toUpperCase()
}

function RowShell({
  token,
  onPress,
  right,
  sub,
}: {
  token: { symbol: string; name: string; imageUrl: string | null }
  onPress(): void
  right: React.ReactNode
  sub?: string
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Logo uri={token.imageUrl} symbol={token.symbol} />
      <View style={styles.names}>
        <Text style={styles.symbol} numberOfLines={1}>
          {token.symbol}
        </Text>
        <Text style={sub ? styles.sub : styles.name} numberOfLines={1}>
          {sub ?? token.name}
        </Text>
      </View>
      <View style={styles.right}>{right}</View>
    </Pressable>
  )
}

function MarketRow({ token, onPress }: { token: FoundToken; onPress(): void }) {
  const { formatUsd } = useMoney()
  const up = (token.change24hPct ?? 0) >= 0
  // Under a day old, the "24h" change counts from launch: say the token is new instead of its name.
  const since = isNewToken(token.createdAt ?? null) ? sinceLabel(token.createdAt ?? null) : null
  return (
    <RowShell
      token={token}
      onPress={onPress}
      sub={since ? t('discover.new', { since: t(`discover.since.${since.unit}`, { n: since.n }) }) : undefined}
      right={
        <>
          <Text style={styles.price}>{formatUsd(token.priceUsd)}</Text>
          <Text
            style={[
              styles.change,
              { color: token.change24hPct === null ? colors.textSubtle : up ? colors.success : colors.danger },
            ]}
          >
            {formatPct(token.change24hPct)}
          </Text>
        </>
      }
    />
  )
}

function LaunchRow({ token, onPress }: { token: LaunchedToken; onPress(): void }) {
  const { formatUsdShort } = useMoney()
  const check = launchCheck(token)
  const since = sinceLabel(token.createdAt)
  return (
    <RowShell
      token={token}
      onPress={onPress}
      sub={[
        since && t(`discover.since.${since.unit}`, { n: since.n }),
        t('discover.pool', { usd: formatUsdShort(token.liquidityUsd) }),
      ]
        .filter(Boolean)
        .join(' · ')}
      right={<RiskLight level={check.level} reasons={check.reasons} compact />}
    />
  )
}

const styles = StyleSheet.create({
  sectionTitle: { fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, minHeight: 52 },
  pressed: { opacity: 0.7 },
  logo: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: colors.primarySoft, overflow: 'hidden' },
  logoImg: { width: 36, height: 36, borderRadius: radius.pill },
  logoBlank: { alignItems: 'center', justifyContent: 'center' },
  logoLetter: { fontFamily: family.bold, color: colors.primary, fontSize: 16 },
  names: { flex: 1, minWidth: 0 },
  symbol: { fontFamily: family.bold, fontSize: 16, color: colors.text },
  name: { fontSize: 13, color: colors.textSubtle, fontFamily: family.regular },
  sub: { fontSize: 12, color: colors.textSubtle, fontFamily: family.mono },
  right: { alignItems: 'flex-end', gap: 2, maxWidth: '55%' },
  price: { fontFamily: family.monoBold, fontSize: 15, color: colors.text },
  change: { fontFamily: family.mono, fontSize: 12, color: colors.textSubtle },
})
