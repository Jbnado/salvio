import { Alert, Linking, View } from 'react-native'
import { CURRENCIES } from '@/src/lib/currency'
import { useCurrency } from '@/src/state/currency'
import { CoinGeckoAttribution } from '@/src/components/CoinGeckoAttribution'
import { t, useLocale } from '@/src/lib/i18n'
import { usePracticeMode } from '@/src/state/practiceMode'
import { useProgress } from '@/src/state/ProgressProvider'
import { Body, Button, Card, Chip, Row, Screen, Small, Title } from '@/src/ui/kit'

export default function SettingsScreen() {
  const [locale, setLocale] = useLocale()
  const { reset } = useProgress()
  const [practice, setPractice] = usePracticeMode()
  const [currency, setCurrency] = useCurrency()

  return (
    <Screen>
      <Title>{t('settings.title')}</Title>

      <Card>
        <Body style={{ fontWeight: '700' }}>{t('settings.language')}</Body>
        <Row>
          <Button
            kind={locale === 'en' ? 'primary' : 'secondary'}
            label="English"
            onPress={() => setLocale('en')}
            style={{ flex: 1 }}
          />
          <Button
            kind={locale === 'pt' ? 'primary' : 'secondary'}
            label="Português"
            onPress={() => setLocale('pt')}
            style={{ flex: 1 }}
          />
        </Row>
      </Card>

      <Card>
        <Body style={{ fontWeight: '700' }}>{t('settings.currency')}</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CURRENCIES.map((c) => (
            <Chip key={c} label={c.toUpperCase()} selected={currency === c} onPress={() => setCurrency(c)} />
          ))}
        </View>
        <Small>{t('settings.currency.body')}</Small>
      </Card>

      <Card>
        <Body style={{ fontWeight: '700' }}>{t('settings.practice')}</Body>
        <Row>
          <Button
            kind={practice === 'sim' ? 'primary' : 'secondary'}
            label={t('settings.practice.sim')}
            onPress={() => setPractice('sim')}
            style={{ flex: 1 }}
          />
          <Button
            kind={practice === 'devnet' ? 'primary' : 'secondary'}
            label={t('settings.practice.devnet')}
            onPress={() => setPractice('devnet')}
            style={{ flex: 1 }}
          />
        </Row>
        <Small>{t('settings.practice.body')}</Small>
      </Card>

      <Card>
        <Body style={{ fontWeight: '700' }}>{t('settings.progress')}</Body>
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
      </Card>

      <Card>
        <Body style={{ fontWeight: '700' }}>{t('settings.about')}</Body>
        <Body muted>{t('settings.aboutBody')}</Body>
        <Button
          kind="ghost"
          label={t('settings.source')}
          onPress={() => Linking.openURL('https://github.com/Jbnado/salvio')}
        />
        <Small>{t('settings.disclaimer')}</Small>
        <CoinGeckoAttribution />
      </Card>
    </Screen>
  )
}
