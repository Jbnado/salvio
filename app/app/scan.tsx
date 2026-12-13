import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useLocalSearchParams } from 'expo-router'
import { addressInText } from '@/src/lib/address'
import { backOr } from '@/src/lib/nav'
import { Pressable, ScrollView, StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ScannerScreen } from '@/src/features/scanner/ScannerScreen'
import { TokenReport } from '@/src/features/scanner/TokenReport'
import { t } from '@/src/lib/i18n'
import { ScreenGradient } from '@/src/ui/kit'
import { colors, space } from '@/src/ui/theme'

const close = () => backOr('/wallet')

/**
 * One token's report (salvio://scan?address=<mint>), or the search when no token is given; salvio://scan?camera=1
 * opens the QR reader straight away (the home-screen shortcut). Works without a wallet.
 * salvio://scan?q=<text> is "Check with Salvio" from another app's selected or shared text: an address in it opens
 * the report, anything else is searched by name.
 */
export default function ScanRoute() {
  const p = useLocalSearchParams<{ address?: string; camera?: string; q?: string }>()
  const shared = typeof p.q === 'string' ? p.q : ''
  const address = (typeof p.address === 'string' && p.address) || addressInText(shared)
  const camera = p.camera
  return (
    <SafeAreaView style={styles.safe}>
      <ScreenGradient />
      {address ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={close} hitSlop={12}>
            <MaterialIcons name="arrow-back" size={26} color={colors.text} />
          </Pressable>
          <TokenReport address={address} />
        </ScrollView>
      ) : (
        <ScannerScreen onClose={close} startWithCamera={camera === '1'} initialInput={shared.trim().slice(0, 60)} />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, gap: space.lg },
})
