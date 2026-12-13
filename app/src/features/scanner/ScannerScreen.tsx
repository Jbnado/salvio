import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Modal, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { classifyQuery, submitAction } from '../../lib/discover'
import { t, useLocale } from '../../lib/i18n'
import { Banner, Body, Button, Card, Title } from '../../ui/kit'
import { colors, family, radius, space } from '../../ui/theme'
import { DiscoverHome, SearchResults } from './Discover'
import { QrScanner } from './QrScanner'

/** Explore: find a token by name, paste or scan its address. A token opens its own report screen. */
export function ScannerScreen({
  onClose,
  startWithCamera,
  initialInput = '',
}: {
  onClose?: () => void
  startWithCamera?: boolean
  /** Text another app shared with Salvio that holds no address: searched by name. */
  initialInput?: string
}) {
  const [input, setInput] = useState(initialInput)
  const [tooShort, setTooShort] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(!!startWithCamera)
  const [debounced, setDebounced] = useState(input)
  useLocale()
  const kind = classifyQuery(input)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(input), 400)
    return () => clearTimeout(id)
  }, [input])

  function edit(text: string) {
    setInput(text)
    setTooShort(false)
  }

  function pick(address: string) {
    router.push({ pathname: '/scan', params: { address } })
  }

  function scan(raw: string) {
    const address = raw.trim()
    const action = submitAction(address)
    if (action === 'nothing') return // empty box: keep the lists, no error
    if (action === 'search')
      setDebounced(address) // search now instead of waiting for the pause
    else if (action === 'too_short') setTooShort(true)
    else pick(address)
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Title>{t('scanner.title')}</Title>
      <Body muted>{t('scanner.subtitle')}</Body>
      <Card>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={edit}
          placeholder={t('scanner.placeholder')}
          placeholderTextColor={colors.textSubtle}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => scan(input)}
        />
        <View style={styles.row}>
          <Button
            label={t(kind === 'name' ? 'scanner.search' : 'scanner.check')}
            onPress={() => scan(input)}
            style={styles.flex}
          />
          <Button
            kind="secondary"
            label={t('scanner.scanQr')}
            icon={<MaterialIcons name="qr-code-scanner" size={20} color={colors.primary} />}
            onPress={() => setCameraOpen(true)}
          />
        </View>
      </Card>

      {tooShort && <Banner tone="info">{t('scanner.tooShort')}</Banner>}
      {kind === 'name' && classifyQuery(debounced) === 'name' && <SearchResults query={debounced} onPick={pick} />}
      {kind === 'empty' && <DiscoverHome onPick={pick} />}
      {onClose && <Button kind="ghost" label={t('common.back')} onPress={onClose} />}

      <Modal visible={cameraOpen} animationType="slide" onRequestClose={() => setCameraOpen(false)}>
        <QrScanner
          onCancel={() => setCameraOpen(false)}
          onAddress={(addr) => {
            setCameraOpen(false)
            pick(addr)
          }}
        />
      </Modal>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: space.xl, gap: space.lg, flexGrow: 1 },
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
})
