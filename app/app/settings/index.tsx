import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { backOr } from '@/src/lib/nav'
import { type PropsWithChildren, useState } from 'react'
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { CoinGeckoAttribution } from '@/src/components/CoinGeckoAttribution'
import { WalletNetworkGuide } from '@/src/components/WalletNetworkGuide'
import { CURRENCIES } from '@/src/lib/currency'
import { practiceSwitch, type PracticeMode } from '@/src/lib/practiceWallet'
import { t, useLocale } from '@/src/lib/i18n'
import { useCurrency } from '@/src/state/currency'
import { usePracticeMode } from '@/src/state/practiceMode'
import { useProgress } from '@/src/state/ProgressProvider'
import { Body, Button, Card, Chip, Perforation, Screen, Small, Title } from '@/src/ui/kit'
import { colors, family, space } from '@/src/ui/theme'

type Open = 'language' | 'currency' | 'practice' | 'advanced' | 'about' | null

/** Settings as a short list: each row shows its current value and opens in place, like a bank app's profile. */
export default function SettingsScreen() {
  const [locale, setLocale] = useLocale()
  const { reset } = useProgress()
  const [practice, setPractice] = usePracticeMode()
  const [currency, setCurrency] = useCurrency()
  const [open, setOpen] = useState<Open>(null)
  const [guide, setGuide] = useState<'on' | 'off' | null>(null)
  const pickPractice = (m: PracticeMode) => {
    const s = practiceSwitch(practice, m)
    if (s.apply) setPractice(m)
    setGuide(s.guide)
  }
  const toggle = (o: Open) => setOpen((cur) => (cur === o ? null : o))

  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={() => backOr('/wallet')}
        hitSlop={12}
      >
        <MaterialIcons name="arrow-back" size={26} color={colors.text} />
      </Pressable>
      <Title>{t('settings.title')}</Title>

      <Card style={styles.list}>
        <Item
          label={t('settings.language')}
          value={locale === 'pt' ? 'Português' : 'English'}
          open={open === 'language'}
          onPress={() => toggle('language')}
        >
          <View style={styles.chips}>
            <Chip label="Português" selected={locale === 'pt'} onPress={() => setLocale('pt')} />
            <Chip label="English" selected={locale === 'en'} onPress={() => setLocale('en')} />
          </View>
        </Item>
        <Perforation />
        <Item
          label={t('settings.currency')}
          value={currency.toUpperCase()}
          open={open === 'currency'}
          onPress={() => toggle('currency')}
        >
          <View style={styles.chips}>
            {CURRENCIES.map((c) => (
              <Chip key={c} label={c.toUpperCase()} selected={currency === c} onPress={() => setCurrency(c)} />
            ))}
          </View>
          <Small>{t('settings.currency.body')}</Small>
        </Item>
        <Perforation />
        <Item
          label={t('settings.practice')}
          value={t(practice === 'sim' ? 'settings.practice.sim' : 'settings.practice.devnet')}
          open={open === 'practice'}
          onPress={() => toggle('practice')}
        >
          <View style={styles.chips}>
            <Chip
              label={t('settings.practice.sim')}
              selected={practice === 'sim'}
              onPress={() => pickPractice('sim')}
            />
            <Chip
              label={t('settings.practice.devnet')}
              selected={practice === 'devnet'}
              onPress={() => pickPractice('devnet')}
            />
          </View>
          <Small>{t('settings.practice.body')}</Small>
        </Item>
      </Card>

      <Card style={styles.list}>
        <Item label={t('settings.about')} open={open === 'about'} onPress={() => toggle('about')}>
          <Body muted>{t('settings.aboutBody')}</Body>
          <Button
            kind="ghost"
            label={t('settings.source')}
            onPress={() => Linking.openURL('https://github.com/Jbnado/salvio')}
          />
        </Item>
        <Perforation />
        <Item label={t('settings.advanced')} open={open === 'advanced'} onPress={() => toggle('advanced')}>
          <Button
            kind="secondary"
            label={t('settings.reset')}
            onPress={() =>
              Alert.alert(t('settings.reset'), t('settings.resetConfirm'), [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('settings.reset'), style: 'destructive', onPress: reset },
              ])
            }
          />
        </Item>
      </Card>

      <Small>{t('settings.disclaimer')}</Small>
      <CoinGeckoAttribution />
      <WalletNetworkGuide
        guide={guide}
        onConfirm={() => {
          if (guide === 'on') setPractice('devnet')
          setGuide(null)
        }}
        onClose={() => setGuide(null)}
      />
    </Screen>
  )
}

function Item({
  label,
  value,
  open,
  onPress,
  children,
}: PropsWithChildren<{ label: string; value?: string; open: boolean; onPress(): void }>) {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onPress}
        style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      >
        <Text style={styles.label}>{label}</Text>
        {value && (
          <Text style={styles.value} numberOfLines={1}>
            {value}
          </Text>
        )}
        <MaterialIcons name={open ? 'expand-less' : 'chevron-right'} size={24} color={colors.textSubtle} />
      </Pressable>
      {open && <View style={styles.panel}>{children}</View>}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { gap: 0, paddingVertical: space.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56 },
  label: { flex: 1, fontFamily: family.semibold, fontSize: 16, color: colors.text },
  value: { fontFamily: family.regular, fontSize: 15, color: colors.textSubtle, maxWidth: '50%' },
  panel: { gap: space.sm, paddingBottom: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pressed: { opacity: 0.7 },
})
