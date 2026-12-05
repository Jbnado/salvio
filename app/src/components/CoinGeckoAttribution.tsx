import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { t } from '../lib/i18n';

/** Required by the hackathon: visible "Data by CoinGecko API" wherever CoinGecko data is shown. */
export function CoinGeckoAttribution() {
  return (
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.coingecko.com/en/api')}>
      <Text style={styles.text}>{t('attribution.coingecko')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 12, color: '#6B7280', textAlign: 'center', paddingVertical: 8 },
});
