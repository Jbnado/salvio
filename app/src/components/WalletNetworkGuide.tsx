import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Modal, Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { t } from '../lib/i18n'
import { Banner, Body, Button, Perforation, Row, Small, Title } from '../ui/kit'
import { colors, paperShadow, radius, space } from '../ui/theme'

type Props = {
  /** 'on': before Devnet mode starts. 'off': after going back to the practice wallet. */
  guide: 'on' | 'off' | null
  onConfirm(): void
  onClose(): void
}

/** Where the test-network switch lives in each wallet, shown at the moment the person changes practice mode. */
export function WalletNetworkGuide({ guide, onConfirm, onClose }: Props) {
  return (
    <Modal visible={guide !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t('common.cancel')} />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        {guide && (
          <>
            <Title>{t(`devnetGuide.${guide}.title`)}</Title>
            <Body>{t(`devnetGuide.${guide}.body`)}</Body>
            <Perforation />
            <WalletSteps guide={guide} />
            {guide === 'on' && <Banner tone="warning">{t('devnetGuide.on.warning')}</Banner>}
            {guide === 'on' ? (
              <Row>
                <Button kind="secondary" label={t('common.cancel')} onPress={onClose} style={styles.flex} />
                <Button label={t('devnetGuide.on.confirm')} onPress={onConfirm} style={styles.flex} />
              </Row>
            ) : (
              <Button label={t('devnetGuide.off.confirm')} onPress={onConfirm} />
            )}
          </>
        )}
      </SafeAreaView>
    </Modal>
  )
}

/** One line per wallet, so Phantom and Solflare each read as their own instruction. */
export function WalletSteps({ guide }: { guide: 'on' | 'off' }) {
  return (
    <View style={styles.steps}>
      <Step wallet="Phantom" text={t(`devnetGuide.${guide}.phantom`)} />
      <Step wallet="Solflare" text={t(`devnetGuide.${guide}.solflare`)} />
    </View>
  )
}

function Step({ wallet, text }: { wallet: string; text: string }) {
  return (
    <View style={styles.step}>
      <MaterialIcons name="settings" size={20} color={colors.primary} />
      <View style={styles.flex}>
        <Body style={styles.wallet}>{wallet}</Body>
        <Small>{text}</Small>
      </View>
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
    gap: space.md,
    ...paperShadow,
  },
  steps: { gap: space.md },
  step: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  wallet: { fontWeight: '700' },
  flex: { flex: 1 },
})
