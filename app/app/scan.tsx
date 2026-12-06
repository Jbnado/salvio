import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScannerScreen } from '@/src/features/scanner/ScannerScreen';

/** Deep link target: salvio://scan?address=<mint>. Works without a connected wallet. */
export default function ScanRoute() {
  const { address } = useLocalSearchParams<{ address?: string }>();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FAFAF7' }}>
      <ScannerScreen initialAddress={typeof address === 'string' ? address : undefined} />
    </SafeAreaView>
  );
}
