import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution';
import { isValidSolanaAddress } from '../../lib/address';
import { getTokens } from '../../lib/api';
import { formatPct, formatUsd } from '../../lib/format';
import { t, useLocale } from '../../lib/i18n';
import { loadWatchlist, saveWatchlist } from '../../lib/watchlist';
import { Banner, Body, Button, Card, Row, Screen, Small, Title } from '../../ui/kit';
import { colors, family, radius } from '../../ui/theme';
import { getTokensChunked } from './walletData';
import { useCurrency } from '../../state/currency';

export function WatchlistScreen() {
  useCurrency(); // redraw prices when the currency changes
  useLocale();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['watchlist'], queryFn: loadWatchlist });
  const prices = useQuery({
    queryKey: ['watchlist-prices', list.data],
    queryFn: () => getTokensChunked(list.data ?? []),
    enabled: !!list.data,
  });
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  async function update(next: string[]) {
    await saveWatchlist(next);
    await qc.invalidateQueries({ queryKey: ['watchlist'] });
    await qc.invalidateQueries({ queryKey: ['watchlist-prices'] });
  }

  async function add() {
    const mint = input.trim();
    setError(null);
    if (!isValidSolanaAddress(mint)) return setError(t('scanner.notAddress'));
    setAdding(true);
    try {
      const [found] = await getTokens([mint]);
      if (!found) return setError(t('watchlist.notFound'));
      await update([...(list.data ?? []), mint]);
      setInput('');
    } catch {
      setError(t('scanner.unavailable'));
    } finally {
      setAdding(false);
    }
  }

  const byMint = new Map((prices.data ?? []).map((p) => [p.address, p]));

  return (
    <Screen>
      <Title>{t('watchlist.title')}</Title>
      <Body muted>{t('watchlist.subtitle')}</Body>

      {(list.data ?? []).map((mint) => {
        const p = byMint.get(mint);
        const up = (p?.change24hPct ?? 0) >= 0;
        return (
          <Card key={mint} onPress={() => router.push({ pathname: '/scan', params: { address: mint } })}>
            <Row style={styles.between}>
              <View>
                <Body style={styles.bold}>{p?.symbol ?? mint.slice(0, 6)}</Body>
                <Small style={{ color: up ? colors.success : colors.danger }}>{formatPct(p?.change24hPct)}</Small>
              </View>
              <Row>
                <Body style={styles.bold}>{formatUsd(p?.priceUsd)}</Body>
                <Pressable
                  accessibilityLabel={t('watchlist.remove')}
                  hitSlop={10}
                  onPress={() => update((list.data ?? []).filter((m) => m !== mint))}
                >
                  <MaterialIcons name="close" size={20} color={colors.textSubtle} />
                </Pressable>
              </Row>
            </Row>
          </Card>
        );
      })}

      <TextInput
        style={styles.input}
        value={input}
        onChangeText={setInput}
        placeholder={t('watchlist.addPlaceholder')}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {error && <Banner tone="danger">{error}</Banner>}
      <Button label={t('watchlist.add')} loading={adding} onPress={add} />
      <CoinGeckoAttribution />
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { justifyContent: 'space-between' },
  bold: { fontWeight: '700' },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 14, fontSize: 15, fontFamily: family.mono, color: colors.text, backgroundColor: colors.surface },
});
