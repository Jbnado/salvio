import { useMobileWallet } from '@wallet-ui/react-native-web3js';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, StyleSheet, TextInput } from 'react-native';
import { BONK_MINT } from '../../../lib/balances';
import { isValidSolanaAddress } from '../../../lib/address';
import { formatAmount } from '../../../lib/format';
import { t } from '../../../lib/i18n';
import type { ActionId, LessonState } from '../../../lib/lessonEngine';
import { Banner, Body, Button, Small } from '../../../ui/kit';
import { colors, family, font, radius } from '../../../ui/theme';
import { QrScanner } from '../../scanner/QrScanner';
import { WalletAppLinks } from '../../../components/WalletAppLinks';
import { ActionError, LESSON_SEND_SOL, runAction, type ActionResult } from '../actions';

type Props = {
  action: ActionId;
  promptKey: string;
  state: LessonState;
  onStart(): void;
  onOk(result: ActionResult): void;
  onFailed(e: ActionError): void;
};

export function DoCard({ action, promptKey, state, onStart, onOk, onFailed }: Props) {
  const wallet = useMobileWallet();
  const [target, setTarget] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scannerOpened, setScannerOpened] = useState(false);
  const [retryAfterSec, setRetryAfterSec] = useState<number | undefined>();

  const targetInvalid = action === 'send_sol' && target.trim() !== '' && !isValidSolanaAddress(target.trim());

  async function go() {
    onStart();
    try {
      const r = await runAction(action, { wallet, target: target.trim() || undefined });
      onOk(r);
    } catch (e) {
      const err = e instanceof ActionError ? e : new ActionError('unknown');
      setRetryAfterSec(err.retryAfterSec);
      onFailed(err);
    }
  }

  const acting = state.status === 'acting';

  return (
    <>
      <Body style={styles.prompt}>{t(promptKey)}</Body>

      {action === 'connect_wallet' && wallet.account && <Banner tone="success">{t('do.connected')}</Banner>}

      {action === 'send_sol' && (
        <>
          <Small>{t('do.send.to')}</Small>
          <TextInput
            style={[styles.input, targetInvalid && styles.inputError]}
            value={target}
            onChangeText={setTarget}
            placeholder={t('do.send.placeholder')}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {targetInvalid && <Small style={styles.error}>{t('scanner.notAddress')}</Small>}
          <Button kind="secondary" label={t('scanner.scanQr')} onPress={() => setScanning(true)} />
          <Small>{t('do.send.amount', { amount: formatAmount(LESSON_SEND_SOL) })}</Small>
          <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)}>
            <QrScanner
              onCancel={() => setScanning(false)}
              onAddress={(addr) => {
                setTarget(addr);
                setScanning(false);
              }}
            />
          </Modal>
        </>
      )}

      {action === 'scan_token' ? (
        scannerOpened ? (
          <Button label={t('do.scan.gotIt')} onPress={() => onOk({})} />
        ) : (
          <Button
            label={t('do.scan.open')}
            onPress={() => {
              setScannerOpened(true);
              router.push({ pathname: '/scan', params: { address: BONK_MINT } });
            }}
          />
        )
      ) : (
        <Button
          label={action === 'connect_wallet' ? t('do.connect') : t('do.doIt')}
          loading={acting}
          disabled={targetInvalid}
          onPress={go}
        />
      )}

      {state.status === 'action_failed' && state.lastError && (
        <>
          <Banner tone="danger">
            {state.lastError === 'faucet_rate_limited'
              ? t('tx.error.faucet_rate_limited', { min: Math.ceil((retryAfterSec ?? 3600) / 60) })
              : t(`tx.error.${state.lastError}`)}
          </Banner>
          <Small>{t('do.cardKept')}</Small>
        </>
      )}

      {/* No wallet yet, or the connect failed because none is installed: install it from the exact store page. */}
      {((action === 'connect_wallet' && !wallet.account) || state.lastError === 'no_wallet') && <WalletAppLinks />}

    </>
  );
}

const styles = StyleSheet.create({
  prompt: { fontSize: font.large, lineHeight: 26 },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 14, fontSize: 15, fontFamily: family.mono, color: colors.text, backgroundColor: colors.surface },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger },
});
