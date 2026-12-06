import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution';
import { RiskLight } from '../../components/RiskLight';
import { isValidSolanaAddress } from '../../lib/address';
import { getRisk } from '../../lib/api';
import { t, useLocale } from '../../lib/i18n';
import { scoreRisk } from '../../lib/risk';
import type { TokenRiskInput } from '../../lib/types';
import { QrScanner } from './QrScanner';

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'error' }
  | { kind: 'result'; token: TokenRiskInput | null; address: string };

export function ScannerScreen({ initialAddress }: { initialAddress?: string }) {
  const [input, setInput] = useState(initialAddress ?? '');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [cameraOpen, setCameraOpen] = useState(false);
  const latest = useRef(0);
  useLocale();

  async function scan(raw: string) {
    const id = ++latest.current; // a slow earlier lookup must not overwrite a newer one
    const address = raw.trim();
    if (!isValidSolanaAddress(address)) {
      setState({ kind: 'invalid' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const token = await getRisk(address);
      if (id === latest.current) setState({ kind: 'result', token, address });
    } catch {
      if (id === latest.current) setState({ kind: 'error' });
    }
  }

  useEffect(() => {
    if (initialAddress) void scan(initialAddress);
  }, [initialAddress]);

  const risk = state.kind === 'result' ? scoreRisk(state.token) : null;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{t('scanner.title')}</Text>
      <Text style={styles.subtitle}>{t('scanner.subtitle')}</Text>
      <TextInput
        style={styles.input}
        value={input}
        onChangeText={setInput}
        placeholder={t('scanner.placeholder')}
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={() => scan(input)}
      />
      <View style={styles.row}>
        <Pressable style={[styles.button, styles.flex]} onPress={() => scan(input)}>
          <Text style={styles.buttonText}>{t('scanner.check')}</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.secondary]} onPress={() => setCameraOpen(true)}>
          <Text style={[styles.buttonText, styles.secondaryText]}>{t('scanner.scanQr')}</Text>
        </Pressable>
      </View>

      {state.kind === 'loading' && <ActivityIndicator size="large" />}
      {state.kind === 'invalid' && <Text style={styles.error}>{t('scanner.notAddress')}</Text>}
      {state.kind === 'error' && <Text style={styles.error}>{t('scanner.unavailable')}</Text>}
      {state.kind === 'result' && risk && (
        <View style={styles.result}>
          <Text style={styles.tokenName}>
            {state.token ? `${state.token.name} (${state.token.symbol})` : t('scanner.unknownToken')}
          </Text>
          <RiskLight level={risk.level} reasons={risk.reasons} />
          <Text style={styles.disclaimer}>{t('scanner.disclaimer')}</Text>
          <CoinGeckoAttribution />
        </View>
      )}

      <Modal visible={cameraOpen} animationType="slide" onRequestClose={() => setCameraOpen(false)}>
        <QrScanner
          onCancel={() => setCameraOpen(false)}
          onAddress={(addr) => {
            setCameraOpen(false);
            setInput(addr);
            void scan(addr);
          }}
        />
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 14, backgroundColor: '#FAFAF7', flexGrow: 1 },
  title: { fontSize: 26, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 15, color: '#4B5563' },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 14, padding: 14, fontSize: 15, backgroundColor: '#FFFFFF' },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  button: { backgroundColor: '#4F46E5', paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  secondary: { backgroundColor: '#EEF2FF' },
  secondaryText: { color: '#4F46E5' },
  error: { color: '#B91C1C', fontSize: 15 },
  result: { gap: 12 },
  tokenName: { fontSize: 20, fontWeight: '700', color: '#111827' },
  disclaimer: { fontSize: 13, color: '#6B7280' },
});
