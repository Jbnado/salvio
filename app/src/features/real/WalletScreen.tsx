import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useQuery } from '@tanstack/react-query';
import { useMobileWallet } from '@wallet-ui/react-native-web3js';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OWNER_KEY } from '../../background/daily';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-qr-code';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution';
import { RealMoneyBanner } from '../../components/RealMoneyBanner';
import { WalletAppLinks } from '../../components/WalletAppLinks';
import type { Holding } from '../../lib/balances';
import { formatAmount, formatPct, shortAddress } from '../../lib/format';
import { t, useLocale } from '../../lib/i18n';
import { classifyTxError, txErrorKey } from '../../lib/txErrors';
import { loadWatchlist } from '../../lib/watchlist';
import { useProgress } from '../../state/ProgressProvider';
import { Banner, Body, Button, Card, Mono, Row, Small, Title } from '../../ui/kit';
import { colors, font, space } from '../../ui/theme';
import { getTokensChunked, useWalletData } from './walletData';
import { useMoney } from '../../state/currency';

export function WalletScreen() {
  const { formatUsd } = useMoney();
  useLocale();
  const { progress } = useProgress();
  const { account, connect, connection } = useMobileWallet();
  const owner = account?.address;
  const data = useWalletData(connection, owner);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const [copied, setCopied] = useState(false);

  // Remember the mainnet address (public) so the daily summary and the widget can show this wallet.
  useEffect(() => {
    if (owner) void AsyncStorage.setItem(OWNER_KEY, owner.toBase58());
  }, [owner]);

  if (!progress.realModeUnlocked) {
    return (
      <Shell>
        <Title>{t('tab.wallet')}</Title>
        <Card>
          <Row>
            <MaterialIcons name="lock" size={22} color={colors.realMoney} />
            <Body style={styles.bold}>{t('learn.realMode.title')}</Body>
          </Row>
          <Body muted>{t('learn.realMode.locked')}</Body>
          <Button label={t('wallet.goLearn')} onPress={() => router.push('/learn')} />
        </Card>
      </Shell>
    );
  }

  if (!owner) {
    return (
      <Shell>
        <RealMoneyBanner />
        <Title>{t('tab.wallet')}</Title>
        <Body muted>{t('wallet.connectIntro')}</Body>
        <Button
          label={t('do.connect')}
          onPress={async () => {
            setConnectError(null);
            try {
              await connect();
            } catch (e) {
              setConnectError(t(txErrorKey(classifyTxError(e), 'mainnet')));
            }
          }}
        />
        {connectError && <Banner tone="danger">{connectError}</Banner>}
        <WalletAppLinks />
        <WatchlistPreview />
      </Shell>
    );
  }

  const address = owner.toBase58();
  const d = data.data;
  const empty = d && d.holdings.length === 0 && d.hidden.length === 0;

  return (
    <Shell refreshing={data.isFetching} onRefresh={() => data.refetch()}>
      <RealMoneyBanner />
      <Card>
        <Small>{t('wallet.total')}</Small>
        <Mono bold style={styles.total}>{d ? formatUsd(d.totalUsd) : '…'}</Mono>
        <Row>
          <Mono style={[styles.flex, styles.addr]}>{shortAddress(address)}</Mono>
          <Button
            kind="ghost"
            label={copied ? t('wallet.copied') : t('wallet.copy')}
            onPress={async () => {
              await Clipboard.setStringAsync(address);
              setCopied(true);
            }}
          />
        </Row>
        <Row>
          <Button label={t('wallet.send')} style={styles.flex} disabled={!d || empty} onPress={() => router.push('/wallet/send')} />
          <Button kind="secondary" label={t('wallet.swap')} style={styles.flex} onPress={() => router.push('/wallet/swap')} />
        </Row>
      </Card>

      <Card onPress={() => router.push('/wallet/checkup')} style={styles.checkup}>
        <Row>
          <MaterialIcons name="health-and-safety" size={28} color={colors.success} />
          <View style={styles.flex}>
            <Body style={styles.bold}>{t('checkup.title')}</Body>
            <Small>{t('checkup.hint')}</Small>
          </View>
        </Row>
      </Card>

      {data.isError && <Banner tone="danger">{t('wallet.loadError')}</Banner>}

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

      {empty && (
        <Card>
          <Body style={styles.bold}>{t('wallet.empty.title')}</Body>
          <Body muted>{t('wallet.empty.body')}</Body>
          <View style={styles.qr}>
            <QRCode value={address} size={180} />
          </View>
          <Small style={styles.center}>{address}</Small>
        </Card>
      )}

      {d?.holdings.map((h) => <HoldingRow key={h.mint} h={h} />)}

      {d && d.hidden.length > 0 && (
        <Card onPress={() => setShowHidden((v) => !v)}>
          <Row>
            <MaterialIcons name={showHidden ? 'expand-less' : 'expand-more'} size={22} color={colors.textMuted} />
            <Body style={styles.bold}>
              {t('spam.hidden')} ({d.hidden.length})
            </Body>
          </Row>
          {showHidden &&
            d.hidden.map(({ holding, reasons }) => (
              <View key={holding.mint} style={styles.hiddenRow}>
                <Body>
                  {holding.symbol} · {formatAmount(holding.amount)}
                </Body>
                <Small>{reasons.map((r) => t(`spam.reason.${r}`)).join(' · ')}</Small>
              </View>
            ))}
        </Card>
      )}

      <WatchlistPreview />
    </Shell>
  );
}

function HoldingRow({ h }: { h: Holding }) {
  const { formatUsd } = useMoney();
  const up = (h.change24hPct ?? 0) >= 0;
  return (
    <Card onPress={() => router.push({ pathname: '/scan', params: { address: h.mint } })}>
      <Row style={styles.between}>
        <View>
          <Body style={styles.bold}>{h.symbol}</Body>
          <Mono style={styles.addr}>{formatAmount(h.amount)}</Mono>
        </View>
        <View style={styles.right}>
          <Mono bold>{formatUsd(h.usd)}</Mono>
          <Mono style={{ fontSize: 13, color: up ? colors.success : colors.danger }}>{formatPct(h.change24hPct)}</Mono>
        </View>
      </Row>
    </Card>
  );
}

function WatchlistPreview() {
  const { formatUsd } = useMoney();
  const q = useQuery({ queryKey: ['watchlist-prices'], queryFn: async () => getTokensChunked(await loadWatchlist()) });
  return (
    <Card>
      <Row style={styles.between}>
        <Body style={styles.bold}>{t('watchlist.title')}</Body>
        <Button kind="ghost" label={t('watchlist.edit')} onPress={() => router.push('/wallet/watchlist')} />
      </Row>
      {q.data?.map((tk) => (
        <Row key={tk.address} style={styles.between}>
          <Body>{tk.symbol}</Body>
          <Row>
            <Body>{formatUsd(tk.priceUsd)}</Body>
            <Small style={{ color: (tk.change24hPct ?? 0) >= 0 ? colors.success : colors.danger }}>{formatPct(tk.change24hPct)}</Small>
          </Row>
        </Row>
      ))}
      {q.isError && <Small>{t('wallet.loadError')}</Small>}
      <CoinGeckoAttribution />
    </Card>
  );
}

function Shell({ children, refreshing, onRefresh }: { children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, gap: space.lg },
  bold: { fontWeight: '700' },
  flex: { flex: 1 },
  between: { justifyContent: 'space-between' },
  right: { alignItems: 'flex-end' },
  warn: { backgroundColor: colors.dangerSoft },
  qr: { alignItems: 'center', padding: space.lg, backgroundColor: colors.surface },
  center: { textAlign: 'center', fontSize: font.small },
  hiddenRow: { paddingVertical: space.xs },
  checkup: { backgroundColor: colors.successSoft },
  total: { fontSize: 34, letterSpacing: -1, lineHeight: 40 },
  addr: { fontSize: 13, color: colors.textSubtle },
});
