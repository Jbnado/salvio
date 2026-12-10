import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CoinGeckoAttribution } from '../../../components/CoinGeckoAttribution'
import { formatAmount, shortAddress } from '../../../lib/format'
import { t } from '../../../lib/i18n'
import { Body, Button, Mono, Perforation, PracticeMark, Row, Small, Title } from '../../../ui/kit'
import { colors, paperShadow, radius, space } from '../../../ui/theme'
import { IDENTITY } from '../../../wallet/WalletProviders'
import type { Approval } from '../practiceActions'

type Props = { approval: Approval | null; onApprove(): void; onReject(): void }

/** The practice wallet's approval sheet: the same questions a real wallet asks, so the habit of reading before approving sticks. */
export function PracticeApprovalSheet({ approval, onApprove, onReject }: Props) {
  return (
    <Modal visible={approval !== null} transparent animationType="slide" onRequestClose={onReject}>
      <Pressable style={styles.backdrop} onPress={onReject} accessibilityLabel={t('practice.sheet.reject')} />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        {approval && <Content approval={approval} />}
        <Small style={styles.hint}>{t('practice.sheet.hint')}</Small>
        <Row>
          <Button kind="secondary" label={t('practice.sheet.reject')} onPress={onReject} style={styles.flex} />
          <Button label={t('practice.sheet.approve')} onPress={onApprove} style={styles.flex} />
        </Row>
      </SafeAreaView>
    </Modal>
  )
}

function Content({ approval }: { approval: Approval }) {
  const host = IDENTITY.uri.replace(/^https?:\/\//, '')
  return (
    <View style={styles.content}>
      <Row style={styles.top}>
        <Row>
          <MaterialIcons name="account-balance-wallet" size={20} color={colors.primary} />
          <Small style={styles.walletName}>{t('practice.sheet.wallet')}</Small>
        </Row>
        <PracticeMark label={t('practice.mark')} />
      </Row>
      <View>
        <Body style={styles.app}>{IDENTITY.name}</Body>
        <Mono style={styles.host}>{host}</Mono>
      </View>

      {approval.kind === 'connect' ? (
        <>
          <Title>{t('practice.sheet.connect.title')}</Title>
          <Body muted>{t('practice.sheet.connect.body')}</Body>
        </>
      ) : (
        <>
          <Title>{t(approval.kind === 'send' ? 'practice.sheet.send.title' : 'practice.sheet.swap.title')}</Title>
          <View style={styles.rows}>
            {approval.kind === 'send' ? (
              <>
                <Line
                  label={t('practice.sheet.to')}
                  value={approval.to ? shortAddress(approval.to) : t('do.send.faucet')}
                  mono={!!approval.to}
                />
                <Line label={t('practice.sheet.amount')} value={`${formatAmount(approval.amountSol)} SOL`} />
              </>
            ) : (
              <>
                <Line label={t('practice.sheet.pay')} value={`${formatAmount(approval.amountSol)} SOL`} />
                <Line label={t('practice.sheet.receive')} value={`${formatAmount(approval.outUsdc)} USDC`} />
              </>
            )}
            <Perforation />
            <Line label={t('practice.sheet.fee')} value={`${formatAmount(approval.feeSol)} SOL`} />
            <Line label={t('practice.sheet.network')} value={t('practice.sheet.networkValue')} />
          </View>
          {approval.kind !== 'send' && <CoinGeckoAttribution />}
        </>
      )}
    </View>
  )
}

function Line({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.line}>
      <Small>{label}</Small>
      {mono ? <Mono style={styles.value}>{value}</Mono> : <Body style={styles.value}>{value}</Body>}
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,42,34,0.45)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg * 2,
    borderTopRightRadius: radius.lg * 2,
    padding: space.xl,
    gap: space.lg,
    ...paperShadow,
  },
  content: { gap: space.md },
  top: { justifyContent: 'space-between' },
  walletName: { fontWeight: '700', color: colors.primary },
  app: { fontWeight: '700' },
  host: { color: colors.textSubtle, fontSize: 13 },
  rows: { gap: space.sm, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: space.md },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  value: { fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  hint: { color: colors.textMuted },
  flex: { flex: 1 },
})
