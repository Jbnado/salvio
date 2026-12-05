import { useQuery } from '@tanstack/react-query';
import { StyleSheet } from 'react-native';
import { CoinGeckoAttribution } from '../../../components/CoinGeckoAttribution';
import { getTokens } from '../../../lib/api';
import { t } from '../../../lib/i18n';
import { formatPct, formatUsd } from '../../../lib/format';
import { Body, Card, Row, Small } from '../../../ui/kit';
import { colors, font } from '../../../ui/theme';

export function LearnCard({ textKey, tokenAddress }: { textKey: string; tokenAddress?: string }) {
  return (
    <>
      <Body style={styles.text}>{t(textKey)}</Body>
      {tokenAddress && <TokenPrice address={tokenAddress} />}
    </>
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
