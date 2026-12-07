import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution';
import { RiskLight } from '../../components/RiskLight';
import { isValidSolanaAddress } from '../../lib/address';
import { getRisk, getSignals } from '../../lib/api';
import { t, useLocale } from '../../lib/i18n';
import { scoreRisk } from '../../lib/risk';
import { describeSignals, type Tone } from '../../lib/signals';
import type { TokenRiskInput } from '../../lib/types';
import { Banner, Body, Button, Card, Mono, Perforation, Small, Title } from '../../ui/kit';
import { colors, family, radius, space } from '../../ui/theme';
import { QrScanner } from './QrScanner';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'error' }
  | { kind: 'result'; token: TokenRiskInput | null; address: string };

/** onClose: when opened on top of something else (a lesson, the quiz, a deep link), there is a way back. */
export function ScannerScreen({ initialAddress, onClose }: { initialAddress?: string; onClose?: () => void }) {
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
      {onClose && (
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={onClose} hitSlop={12} style={styles.close}>
          <MaterialIcons name="close" size={28} color={colors.text} />
        </Pressable>
      )}
      <Title>{t('scanner.title')}</Title>
      <Body muted>{t('scanner.subtitle')}</Body>
      <Card>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder={t('scanner.placeholder')}
          placeholderTextColor={colors.textSubtle}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={() => scan(input)}
        />
        <View style={styles.row}>
          <Button label={t('scanner.check')} onPress={() => scan(input)} style={styles.flex} />
          <Button
            kind="secondary"
            label={t('scanner.scanQr')}
            icon={<MaterialIcons name="qr-code-scanner" size={20} color={colors.primary} />}
            onPress={() => setCameraOpen(true)}
          />
        </View>
      </Card>

      {state.kind === 'loading' && <ActivityIndicator size="large" color={colors.primary} />}
      {state.kind === 'invalid' && <Banner tone="danger">{t('scanner.notAddress')}</Banner>}
      {state.kind === 'error' && <Banner tone="danger">{t('scanner.unavailable')}</Banner>}
      {state.kind === 'result' && risk && (
        <View style={styles.result}>
          <View>
            <Text style={styles.tokenName}>
              {state.token ? `${state.token.name} (${state.token.symbol})` : t('scanner.unknownToken')}
            </Text>
            <Mono style={styles.address}>{state.address}</Mono>
          </View>
          <RiskLight level={risk.level} reasons={risk.reasons} />
          {state.token && <LiveSignals address={state.address} />}
          <Small>{t('scanner.disclaimer')}</Small>
          <CoinGeckoAttribution />
        </View>
      )}
      {onClose && state.kind !== 'idle' && state.kind !== 'loading' && (
        <Button label={t('common.back')} onPress={onClose} />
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

const TONE: Record<Tone, string> = { good: colors.success, neutral: colors.textSubtle, bad: colors.danger };
const TONE_ICON = { good: 'trending-up', neutral: 'trending-flat', bad: 'trending-down' } as const;

/** What the market is doing with this token right now: holders coming or going, one big wallet, big trades. */
function LiveSignals({ address }: { address: string }) {
  const q = useQuery({ queryKey: ['signals', address], queryFn: () => getSignals(address), staleTime: 600_000 });
  if (q.isLoading) return <ActivityIndicator color={colors.primary} />;
  const lines = q.data ? describeSignals(q.data) : [];
  if (!lines.length) return null;
  return (
    <Card>
      <Body style={styles.signalsTitle}>{t('signals.title')}</Body>
      <Perforation />
      {lines.map((l) => (
        <View key={l.key} style={styles.signalRow}>
          <MaterialIcons name={TONE_ICON[l.tone]} size={20} color={TONE[l.tone]} />
          <Body style={styles.signalText}>{t(l.key, l.vars)}</Body>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  close: { alignSelf: 'flex-start' },
  signalsTitle: { fontWeight: '700' },
  signalRow: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  signalText: { flex: 1, fontSize: 15, lineHeight: 21 },
  container: { padding: space.xl, gap: space.lg, backgroundColor: colors.bg, flexGrow: 1 },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 15,
    fontFamily: family.mono,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
  result: { gap: space.md },
  tokenName: { fontSize: 22, fontFamily: family.black, color: colors.text, letterSpacing: -0.3 },
  address: { fontSize: 12, color: colors.textSubtle, marginTop: 2 },
});
