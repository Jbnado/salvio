import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScannerScreen } from '@/src/features/scanner/ScannerScreen';
import { colors } from '@/src/ui/theme';

/** Deep link target: salvio://scan?address=<mint>. Works without a connected wallet. */
export default function ScanRoute() {
  const { address } = useLocalSearchParams<{ address?: string }>();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScannerScreen
        initialAddress={typeof address === 'string' ? address : undefined}
        onClose={() => (router.canGoBack() ? router.back() : router.replace('/learn'))}
      />
    </SafeAreaView>
  );
}
