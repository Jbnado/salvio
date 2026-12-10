import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { router } from 'expo-router'
import { useState } from 'react'
import { Modal, StyleSheet, TextInput, View } from 'react-native'
import { BONK_MINT } from '../../../lib/balances'
import { isValidSolanaAddress } from '../../../lib/address'
import { formatAmount } from '../../../lib/format'
import { t } from '../../../lib/i18n'
import { type ActionId, type LessonState, needsWalletSignature, usesPracticeWallet } from '../../../lib/lessonEngine'
import { Banner, Body, Button, Card, Row, Small } from '../../../ui/kit'
import { colors, family, font, radius } from '../../../ui/theme'
import { QrScanner } from '../../scanner/QrScanner'
import { WalletAppLinks } from '../../../components/WalletAppLinks'
import { WalletSteps } from '../../../components/WalletNetworkGuide'
import { usePracticeMode } from '../../../state/practiceMode'
import { ActionError, LESSON_SEND_SOL, runAction, type ActionResult } from '../actions'
import { practiceApproval, runPracticeAction, type Approval } from '../practiceActions'
import { PracticeApprovalSheet } from './PracticeApprovalSheet'

type Props = {
  action: ActionId
  promptKey: string
  state: LessonState
  onStart(): void
  onOk(result: ActionResult): void
  onFailed(e: ActionError): void
}

export function DoCard({ action, promptKey, state, onStart, onOk, onFailed }: Props) {
  const wallet = useMobileWallet()
  const [mode] = usePracticeMode()
  const sim = usesPracticeWallet(mode, action)
  /** Open while the practice wallet waits for Approve/Reject. */
  const [approval, setApproval] = useState<Approval | null>(null)
  const [target, setTarget] = useState('')
  /** Sending back to the faucet is the default; another address is opt-in. */
  const [custom, setCustom] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scannerOpened, setScannerOpened] = useState(false)
  const [retryAfterSec, setRetryAfterSec] = useState<number | undefined>()

  const targetInvalid = action === 'send_sol' && custom && target.trim() !== '' && !isValidSolanaAddress(target.trim())

  function fail(e: unknown) {
    const err = e instanceof ActionError ? e : new ActionError('unknown')
    setRetryAfterSec(err.retryAfterSec)
    onFailed(err)
  }

  async function go() {
    onStart()
    const to = (custom && target.trim()) || undefined
    try {
      if (sim) {
        const a = await practiceApproval(action, to)
        if (a) return setApproval(a) // the sheet decides
        return onOk(await runPracticeAction(action, null))
      }
      onOk(await runAction(action, { wallet, target: to }))
    } catch (e) {
      fail(e)
    }
  }

  async function approve() {
    const a = approval
    setApproval(null)
    try {
      onOk(await runPracticeAction(action, a))
    } catch (e) {
      fail(e)
    }
  }

  const acting = state.status === 'acting'

  return (
    <>
      <Body style={styles.prompt}>{t(promptKey)}</Body>

      {action === 'connect_wallet' && !sim && wallet.account && <Banner tone="success">{t('do.connected')}</Banner>}

      {action === 'send_sol' && (
        <>
          <Small>{t('do.send.to')}</Small>
          {custom ? (
            <>
              <TextInput
                style={[styles.input, targetInvalid && styles.inputError]}
                value={target}
                onChangeText={setTarget}
                placeholder={t('do.send.placeholder')}
                placeholderTextColor={colors.textSubtle}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {targetInvalid && <Small style={styles.error}>{t('scanner.notAddress')}</Small>}
              <Button kind="secondary" label={t('scanner.scanQr')} onPress={() => setScanning(true)} />
              <Button
                kind="ghost"
                label={t('do.send.useFaucet')}
                onPress={() => {
                  setCustom(false)
                  setTarget('')
                }}
              />
            </>
          ) : (
            <>
              <Card>
                <Row>
                  <MaterialIcons name="water-drop" size={24} color={colors.primary} />
                  <View style={styles.flex}>
                    <Body style={styles.bold}>{t('do.send.faucet')}</Body>
                    <Small>{t('do.send.faucetHint')}</Small>
                  </View>
                </Row>
              </Card>
              <Button kind="ghost" label={t('do.send.other')} onPress={() => setCustom(true)} />
            </>
          )}
          <Small>{t('do.send.amount', { amount: formatAmount(LESSON_SEND_SOL) })}</Small>
          <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)}>
            <QrScanner
              onCancel={() => setScanning(false)}
              onAddress={(addr) => {
                setTarget(addr)
                setCustom(true)
                setScanning(false)
              }}
            />
          </Modal>
        </>
      )}

      {!sim && needsWalletSignature(action) && (
        <Card>
          <Row>
            <MaterialIcons name="swap-horiz" size={22} color={colors.primary} />
            <Body style={[styles.flex, styles.bold]}>{t('do.devnetTip')}</Body>
          </Row>
          <WalletSteps guide="on" />
        </Card>
      )}

      {!sim && action === 'receive_faucet' && (
        <Card>
          <Row>
            <MaterialIcons name="info-outline" size={22} color={colors.primary} />
            <Small style={styles.flex}>{t('do.receive.devnetBalance')}</Small>
          </Row>
        </Card>
      )}

      {action === 'scan_token' ? (
        scannerOpened ? (
          <Button label={t('do.scan.gotIt')} onPress={() => onOk({})} />
        ) : (
          <Button
            label={t('do.scan.open')}
            onPress={() => {
              setScannerOpened(true)
              router.push({ pathname: '/scan', params: { address: BONK_MINT } })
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
              : state.lastError === 'user_rejected' && !sim && needsWalletSignature(action)
                ? t('tx.error.lesson.user_rejected')
                : t(`tx.error.${state.lastError}`)}
          </Banner>
          <Small>{t('do.cardKept')}</Small>
        </>
      )}

      {/* No wallet yet, or the connect failed because none is installed: install it from the exact store page. */}
      {!sim && ((action === 'connect_wallet' && !wallet.account) || state.lastError === 'no_wallet') && (
        <WalletAppLinks />
      )}

      <PracticeApprovalSheet
        approval={approval}
        onApprove={approve}
        onReject={() => {
          setApproval(null)
          fail(new ActionError('user_rejected'))
        }}
      />
    </>
  )
}

const styles = StyleSheet.create({
  prompt: { fontSize: font.large, lineHeight: 26 },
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
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
})
