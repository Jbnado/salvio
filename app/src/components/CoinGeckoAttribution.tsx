import { Linking, Pressable, StyleSheet, Text } from 'react-native'
import { t } from '../lib/i18n'
import { colors, family } from '../ui/theme'

/** Required by the hackathon: "Powered by Coingecko API" (an attribution guide wording) wherever its data is shown. */
export function CoinGeckoAttribution() {
  return (
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://www.coingecko.com/en/api')}>
      <Text style={styles.text}>{t('attribution.coingecko')}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  text: {
    fontSize: 12,
    fontFamily: family.mono,
    color: colors.textSubtle,
    textAlign: 'center',
    paddingVertical: 8,
    letterSpacing: 0.3,
  },
})
