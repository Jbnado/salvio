import { SafeAreaView } from 'react-native-safe-area-context'
import { ScannerScreen } from '@/src/features/scanner/ScannerScreen'
import { ScreenGradient } from '@/src/ui/kit'
import { colors } from '@/src/ui/theme'

export default function ScannerTab() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScreenGradient />
      <ScannerScreen />
    </SafeAreaView>
  )
}
