import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import { type ComponentProps, useEffect, useState } from 'react'
import { Alert, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import QRCode from 'react-qr-code'
import { SafeAreaView } from 'react-native-safe-area-context'
import { OWNER_KEY } from '../../background/daily'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import { RealMoneyBanner } from '../../components/RealMoneyBanner'
import { WalletAppLinks } from '../../components/WalletAppLinks'
import { lessonById, REQUIRED_IDS } from '../../lessons'
import { getTrending } from '../../lib/api'
import { isNewToken } from '../../lib/discover'
import type { Holding } from '../../lib/balances'
import { formatAmount, formatPct, shortAddress } from '../../lib/format'
import { learnCard, shortcutState } from '../../lib/home'
import { t, useLocale } from '../../lib/i18n'
import { summarize } from '../../lib/portfolio'
import { classifyTxError, txErrorKey } from '../../lib/txErrors'
import { loadWatchlist } from '../../lib/watchlist'
import { useMoney } from '../../state/currency'
import { useProgress } from '../../state/ProgressProvider'
import { Banner, Body, Button, Card, Mono, Perforation, ProgressBar, Small } from '../../ui/kit'
import { colors, family, radius, space } from '../../ui/theme'
import { getTokensChunked, useWalletData } from '../real/walletData'
import { WatchdogCard } from '../real/WatchdogCard'

const HIDE_KEY = 'home:hideBalance'
const TOKENS_FOLDED = 4
type IconName = ComponentProps<typeof MaterialIcons>['name']

/**
 * The home, laid out like a digital bank: the balance on top, round shortcuts under it, then one card per topic
 * (the watchdog, your tokens, learning, what's hot). Each card says one thing and opens the screen behind it.
 */
export function HomeScreen() {
  useLocale()
  const { formatUsd } = useMoney()
  const { progress, skipToReal } = useProgress()
  const { account, connect, connection } = useMobileWallet()
  const owner = account?.address
  const data = useWalletData(connection, owner)
  const [hidden, setHidden] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)

  useEffect(() => {
    void AsyncStorage.getItem(HIDE_KEY).then((v) => setHidden(v === '1'))
  }, [])
  // Remember the mainnet address (public) so the daily summary and the widget can show this wallet.
  useEffect(() => {
    if (owner) void AsyncStorage.setItem(OWNER_KEY, owner.toBase58())
  }, [owner])

  const toggleHidden = () => {
    setHidden((h) => {
      void AsyncStorage.setItem(HIDE_KEY, h ? '0' : '1')
      return !h
    })
  }

  const unlocked = progress.realModeUnlocked
  const d = owner && unlocked ? data.data : undefined
  const address = owner?.toBase58()
  const hasFunds = !!d && (d.holdings.length > 0 || d.solBalance > 0)
  const shortcuts = shortcutState({ connected: !!owner && unlocked, hasFunds })
  const summary = d ? summarize(d.holdings, []) : null
  const empty = !!d && d.holdings.length === 0 && d.hidden.length === 0

  async function doConnect() {
    setConnectError(null)
    try {
      await connect()
    } catch (e) {
      setConnectError(t(txErrorKey(classifyTxError(e), 'mainnet')))
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          d ? <RefreshControl refreshing={data.isFetching} onRefresh={() => void data.refetch()} /> : undefined
        }
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('tab.settings')}
            onPress={() => router.push('/settings')}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{address ? address[0].toUpperCase() : 'S'}</Text>
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.hello}>{t('home.hello')}</Text>
            {address && <Mono style={styles.addr}>{shortAddress(address)}</Mono>}
          </View>
          {d && (
            <IconButton
              name={hidden ? 'visibility-off' : 'visibility'}
              label={t(hidden ? 'home.showBalance' : 'home.hideBalance')}
              onPress={toggleHidden}
            />
          )}
          <IconButton name="settings" label={t('tab.settings')} onPress={() => router.push('/settings')} />
        </View>

        {unlocked && owner && <RealMoneyBanner />}

        {/* The balance, or what stands between the person and it. */}
        {!unlocked ? (
          <Card style={styles.lockedSlip}>
            <View style={styles.rowCenter}>
              <MaterialIcons name="lock" size={22} color={colors.realMoney} />
              <Body style={styles.bold}>{t('learn.realMode.title')}</Body>
            </View>
            <Body muted>{t('learn.realMode.locked')}</Body>
            <Button label={t('home.learnFirst')} onPress={() => router.push('/learn')} />
            <Button
              kind="ghost"
              label={t('learn.skip')}
              onPress={() =>
                Alert.alert(t('learn.skip'), t('learn.skipConfirm'), [
                  { text: t('common.cancel'), style: 'cancel' },
                  { text: t('learn.skipYes'), onPress: skipToReal },
                ])
              }
            />
          </Card>
        ) : !owner ? (
          <Card>
            <Body style={styles.bold}>{t('home.connect.title')}</Body>
            <Body muted>{t('wallet.connectIntro')}</Body>
            <Button label={t('do.connect')} onPress={doConnect} />
            {connectError && <Banner tone="danger">{connectError}</Banner>}
          </Card>
        ) : (
          <View style={styles.balance}>
            <Small>{t('wallet.total')}</Small>
            <Text style={styles.total} accessibilityLabel={hidden ? t('home.balanceHidden') : undefined}>
              {hidden ? '••••••' : d ? formatUsd(d.totalUsd) : '…'}
            </Text>
            {summary?.change24hPct != null && !hidden && (
              <Text style={[styles.change, { color: summary.change24hPct >= 0 ? colors.success : colors.danger }]}>
                {t('home.today', { pct: formatPct(summary.change24hPct) })}
              </Text>
            )}
          </View>
        )}

        <View style={styles.shortcuts}>
          <Shortcut
            icon="call-received"
            label={t('home.receive')}
            enabled={shortcuts.receive}
            active={receiveOpen}
            onPress={() => setReceiveOpen((o) => !o)}
          />
          <Shortcut
            icon="call-made"
            label={t('wallet.send')}
            enabled={shortcuts.send}
            onPress={() => router.push('/wallet/send')}
          />
          <Shortcut
            icon="swap-horiz"
            label={t('wallet.swap')}
            enabled={shortcuts.swap}
            onPress={() => router.push('/wallet/swap')}
          />
          <Shortcut
            icon="qr-code-scanner"
            label={t('home.check')}
            enabled={shortcuts.check}
            onPress={() => router.push('/scanner')}
          />
          <Shortcut
            icon="health-and-safety"
            label={t('home.checkup')}
            enabled={shortcuts.checkup}
            onPress={() => router.push('/wallet/checkup')}
          />
        </View>

        {address && (receiveOpen || empty) && (
          <Card>
            <Body style={styles.bold}>{t(empty ? 'wallet.empty.title' : 'home.receive')}</Body>
            <Body muted>{t('wallet.empty.body')}</Body>
            <View style={styles.qr}>
              <QRCode value={address} size={170} />
            </View>
            <Mono style={styles.fullAddr}>{address}</Mono>
            <Button
              kind="secondary"
              label={copied ? t('wallet.copied') : t('wallet.copy')}
              onPress={async () => {
                await Clipboard.setStringAsync(address)
                setCopied(true)
              }}
            />
          </Card>
        )}

        {d && <WatchdogCard holdings={d.holdings} />}
        {data.isError && owner && unlocked && <Banner tone="danger">{t('wallet.loadError')}</Banner>}

        {d && d.dust.length > 0 && (
          <Card style={styles.warn}>
            <Body style={styles.bold}>{t('wallet.dust.title')}</Body>
            {d.dust.map((x) => (
              <Body key={x.from} muted>
                {t('wallet.dust.body', { fake: shortAddress(x.from), real: shortAddress(x.looksLike) })}
              </Body>
            ))}
          </Card>
        )}

        {d && !empty && <TokensCard holdings={d.holdings} hiddenCount={d.hidden.length} masked={hidden} />}

        <LearnCard />
        <TrendingStrip />
        <WatchlistCard />
        {unlocked && !owner && <WalletAppLinks />}
        <CoinGeckoAttribution />
      </ScrollView>
    </SafeAreaView>
  )
}

function IconButton({ name, label, onPress }: { name: IconName; label: string; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
    >
      <MaterialIcons name={name} size={24} color={colors.text} />
    </Pressable>
  )
}

function Shortcut({
  icon,
  label,
  enabled,
  active,
  onPress,
}: {
  icon: IconName
  label: string
  enabled: boolean
  active?: boolean
  onPress(): void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled, selected: !!active }}
      disabled={!enabled}
      onPress={onPress}
      style={({ pressed }) => [styles.shortcut, !enabled && styles.off, pressed && styles.pressed]}
    >
      <View style={[styles.shortcutCircle, active && styles.shortcutCircleOn]}>
        <MaterialIcons name={icon} size={26} color={active ? colors.onPrimary : colors.primary} />
      </View>
      <Text style={styles.shortcutLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

/** A card's title line: what it is, and an arrow when it opens something. */
function CardHead({ icon, title, onPress }: { icon: IconName; title: string; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={styles.cardHead} accessibilityRole="button">
      <MaterialIcons name={icon} size={22} color={colors.primary} />
      <Body style={[styles.bold, styles.flex]}>{title}</Body>
      {onPress && <MaterialIcons name="chevron-right" size={24} color={colors.textSubtle} />}
    </Pressable>
  )
}

function TokensCard({ holdings, hiddenCount, masked }: { holdings: Holding[]; hiddenCount: number; masked: boolean }) {
  const { formatUsd } = useMoney()
  const [open, setOpen] = useState(false)
  const shown = open ? holdings : holdings.slice(0, TOKENS_FOLDED)
  return (
    <Card>
      <CardHead icon="toll" title={t('home.tokens')} />
      <Perforation />
      {shown.map((h) => {
        const up = (h.change24hPct ?? 0) >= 0
        return (
          <Pressable
            key={h.mint}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/scan', params: { address: h.mint } })}
            style={({ pressed }) => [styles.tokenRow, pressed && styles.pressed]}
          >
            <View style={styles.flex}>
              <Body style={styles.bold}>{h.symbol}</Body>
              <Mono style={styles.addr}>{masked ? '•••' : formatAmount(h.amount)}</Mono>
            </View>
            <View style={styles.right}>
              <Mono bold>{masked ? '•••' : formatUsd(h.usd)}</Mono>
              <Mono style={{ fontSize: 13, color: up ? colors.success : colors.danger }}>
                {formatPct(h.change24hPct)}
              </Mono>
            </View>
          </Pressable>
        )
      })}
      {holdings.length > TOKENS_FOLDED && (
        <Button
          kind="ghost"
          label={open ? t('home.tokens.less') : t('home.tokens.all', { count: holdings.length })}
          onPress={() => setOpen((o) => !o)}
        />
      )}
      {hiddenCount > 0 && <Small>{t('home.tokens.hidden', { count: hiddenCount })}</Small>}
    </Card>
  )
}

function LearnCard() {
  const { progress } = useProgress()
  const card = learnCard(progress, REQUIRED_IDS)
  const lesson = card.kind === 'next' ? lessonById(card.lessonId) : undefined
  return (
    <Card onPress={() => router.push(card.kind === 'challenge' ? '/learn/quiz' : '/learn')}>
      <CardHead icon="school" title={t('tab.learn')} />
      {card.kind === 'next' ? (
        <Body>{t('home.learn.next', { n: card.number, title: lesson ? t(lesson.titleKey) : '' })}</Body>
      ) : (
        <Body>{t('home.learn.challenge')}</Body>
      )}
      <View style={styles.rowCenter}>
        <ProgressBar value={card.done / card.total} style={styles.flex} />
        <Small>{t('learn.progress', { done: card.done, total: card.total })}</Small>
      </View>
      <Button kind="ghost" label={t('home.learn.all')} onPress={() => router.push('/learn')} />
    </Card>
  )
}

/** Most searched Solana tokens right now, as a strip of small slips to swipe through. */
function TrendingStrip() {
  const q = useQuery({ queryKey: ['trending'], queryFn: getTrending, staleTime: 300_000 })
  if (!q.data?.length) return null
  return (
    <View style={styles.strip}>
      <CardHead
        icon="local-fire-department"
        title={t('discover.trending.title')}
        onPress={() => router.push('/scanner')}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stripRow}>
        {q.data.slice(0, 8).map((tk) => {
          const up = (tk.change24hPct ?? 0) >= 0
          return (
            <Pressable
              key={tk.address}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/scan', params: { address: tk.address } })}
              style={({ pressed }) => [styles.mini, pressed && styles.pressed]}
            >
              <View style={styles.miniLogo}>
                <Text style={styles.miniLetter}>{tk.symbol.slice(0, 1).toUpperCase()}</Text>
                {tk.imageUrl && (
                  <Image source={{ uri: tk.imageUrl }} style={[styles.miniImg, StyleSheet.absoluteFill]} />
                )}
              </View>
              <Text style={styles.miniSymbol} numberOfLines={1}>
                {tk.symbol}
              </Text>
              <Mono style={{ fontSize: 12, color: up ? colors.success : colors.danger }}>
                {formatPct(tk.change24hPct)}
              </Mono>
              {isNewToken(tk.createdAt ?? null) && <Text style={styles.newTag}>{t('discover.newShort')}</Text>}
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

function WatchlistCard() {
  const { formatUsd } = useMoney()
  const q = useQuery({ queryKey: ['watchlist-prices'], queryFn: async () => getTokensChunked(await loadWatchlist()) })
  return (
    <Card>
      <CardHead icon="bookmark-border" title={t('watchlist.title')} onPress={() => router.push('/wallet/watchlist')} />
      <Perforation />
      {q.data?.map((tk) => (
        <Pressable
          key={tk.address}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/scan', params: { address: tk.address } })}
          style={({ pressed }) => [styles.tokenRow, pressed && styles.pressed]}
        >
          <Body style={styles.flex}>{tk.symbol}</Body>
          <Mono>{formatUsd(tk.priceUsd)}</Mono>
          <Mono style={[styles.pct, { color: (tk.change24hPct ?? 0) >= 0 ? colors.success : colors.danger }]}>
            {formatPct(tk.change24hPct)}
          </Mono>
        </Pressable>
      ))}
      {q.isError && <Small>{t('wallet.loadError')}</Small>}
    </Card>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxl * 2 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.onPrimary, fontFamily: family.black, fontSize: 18 },
  hello: { fontFamily: family.bold, fontSize: 20, color: colors.text },
  iconBtn: { padding: space.xs },
  balance: { gap: 2, paddingVertical: space.sm },
  total: { fontFamily: family.monoBold, fontSize: 38, letterSpacing: -1, color: colors.text },
  change: { fontFamily: family.mono, fontSize: 14 },
  shortcuts: { flexDirection: 'row', justifyContent: 'space-between' },
  shortcut: { alignItems: 'center', gap: space.xs, width: 64 },
  shortcutCircle: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutCircleOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  shortcutLabel: { fontFamily: family.semibold, fontSize: 12, color: colors.text },
  off: { opacity: 0.35 },
  pressed: { opacity: 0.7 },
  lockedSlip: { backgroundColor: colors.realMoneySoft },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tokenRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, minHeight: 48 },
  right: { alignItems: 'flex-end' },
  pct: { fontSize: 12, width: 64, textAlign: 'right' },
  bold: { fontWeight: '700' },
  flex: { flex: 1 },
  addr: { fontSize: 13, color: colors.textSubtle },
  fullAddr: { fontSize: 12, color: colors.textSubtle, textAlign: 'center' },
  qr: { alignItems: 'center', padding: space.lg, backgroundColor: colors.surface },
  warn: { backgroundColor: colors.dangerSoft },
  strip: { gap: space.sm },
  stripRow: { gap: space.sm, paddingRight: space.xl },
  mini: {
    width: 92,
    padding: space.md,
    gap: 4,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  miniLogo: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  miniImg: { width: 32, height: 32, borderRadius: radius.pill },
  miniLetter: { fontFamily: family.bold, color: colors.primary },
  miniSymbol: { fontFamily: family.bold, fontSize: 14, color: colors.text },
  newTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.warningSoft,
    color: colors.warning,
    fontFamily: family.bold,
    fontSize: 11,
    overflow: 'hidden',
  },
})
