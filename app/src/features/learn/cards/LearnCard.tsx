import { useQuery } from '@tanstack/react-query';
import { StyleSheet } from 'react-native';
import { CoinGeckoAttribution } from '../../../components/CoinGeckoAttribution';
import { getSwapCompare, getTokens } from '../../../lib/api';
import { compareRows } from '../../../lib/compare';
import { t } from '../../../lib/i18n';
import { formatAmount, formatPct, formatUsd } from '../../../lib/format';
import { Body, Card, Row, Small } from '../../../ui/kit';
import { colors, font } from '../../../ui/theme';

export function LearnCard({ textKey, tokenAddress, widget }: { textKey: string; tokenAddress?: string; widget?: 'dex_compare' }) {
  return (
    <>
      <Body style={styles.text}>{t(textKey)}</Body>
      {tokenAddress && <TokenPrice address={tokenAddress} />}
      {widget === 'dex_compare' && <DexCompare />}
    </>
  );
}

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

/** 1 SOL → USDC on single DEXs against Jupiter's combined route (live mainnet quotes, nothing is traded). */
export function DexCompare() {
  const q = useQuery({
    queryKey: ['dex-compare'],
    queryFn: () => getSwapCompare({ inputMint: SOL_MINT, outputMint: USDC_MINT, amount: '1000000000' }),
    staleTime: 60_000,
  });
  if (q.isLoading) return <Small>{t('common.loading')}</Small>;
  if (!q.data) return <Small>{t('compare.error')}</Small>;
  const rows = compareRows(q.data, 6);
  return (
    <Card>
      <Small>{t('compare.title')}</Small>
      {rows.dexes.map((d) => (
        <Row key={d.name} style={styles.between}>
          <Body>{d.name}</Body>
          <Body>
            {formatAmount(d.amount)} USDC
            {d.lessThanJupiter > 0 ? <Small style={{ color: colors.danger }}>{`  −${formatAmount(d.lessThanJupiter)}`}</Small> : null}
          </Body>
        </Row>
      ))}
      <Row style={styles.between}>
        <Body style={styles.symbol}>{t('compare.jupiter')}</Body>
        <Body style={[styles.symbol, { color: colors.success }]}>{formatAmount(rows.jupiter)} USDC</Body>
      </Row>
      {rows.route ? <Small>{t('swap.route', { route: rows.route })}</Small> : null}
    </Card>
  );
}

/** Live price from CoinGecko for the lesson's example token. */
export function TokenPrice({ address }: { address: string }) {
  const q = useQuery({ queryKey: ['tokens', address], queryFn: () => getTokens([address]) });
  const token = q.data?.[0];
  if (q.isLoading) return <Small>{t('common.loading')}</Small>;
  if (!token) return null;
  const up = (token.change24hPct ?? 0) >= 0;
  return (
    <Card>
      <Row style={styles.between}>
        <Body style={styles.symbol}>{token.symbol}</Body>
        <Body style={styles.price}>{formatUsd(token.priceUsd)}</Body>
      </Row>
      <Small style={{ color: up ? colors.success : colors.danger }}>{t('price.change24h', { change: formatPct(token.change24hPct) })}</Small>
      <CoinGeckoAttribution />
    </Card>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: font.large, lineHeight: 28 },
  between: { justifyContent: 'space-between' },
  symbol: { fontWeight: '800' },
  price: { fontWeight: '800', fontSize: font.large },
});
