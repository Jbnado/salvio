import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Image, StyleSheet, View } from 'react-native'
import { colors } from '../ui/theme'

// GeckoTerminal's logo host answers Android's default HTTP client with a 403, so logos are fetched as a browser would.
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36',
}

/** A token's logo over the coins icon, so a token with no logo (or one still loading) never shows a bare letter. */
export function TokenLogo({ uri, size = 36 }: { uri: string | null; size?: number }) {
  const box = { width: size, height: size, borderRadius: size / 2 }
  return (
    <View style={[styles.blank, box]}>
      <MaterialIcons name="toll" size={Math.round(size * 0.55)} color={colors.primary} />
      {uri ? <Image source={{ uri, headers: HEADERS }} style={[StyleSheet.absoluteFill, box]} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  blank: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft, overflow: 'hidden' },
})
