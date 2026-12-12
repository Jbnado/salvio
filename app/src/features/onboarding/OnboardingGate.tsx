import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { t, useLocale } from '../../lib/i18n'
import { loadOnboardingSeen, markOnboardingSeen, ONBOARDING_STEPS, shouldShowOnboarding } from '../../lib/onboarding'
import { useProgress } from '../../state/ProgressProvider'
import { Art } from '../../ui/art/Art'
import { Body, Button, Mono, ScreenGradient, Small, Title } from '../../ui/kit'
import { colors, space } from '../../ui/theme'

/** Covers the app on a true first launch with three slips; gone for good once skipped or finished. */
export function OnboardingGate() {
  const { ready, progress } = useProgress()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!ready) return
    let alive = true
    loadOnboardingSeen().then((seen) => alive && setShow(shouldShowOnboarding(seen, progress)))
    return () => {
      alive = false
    }
    // Decided once, when progress first loads: finishing a lesson later must not reopen or close it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  if (!show) return null
  return (
    <Onboarding
      onDone={(startLesson) => {
        void markOnboardingSeen()
        setShow(false)
        if (startLesson) router.push({ pathname: '/learn/lesson/[id]', params: { id: 'wallet' } })
      }}
    />
  )
}

function Onboarding({ onDone }: { onDone(startLesson: boolean): void }) {
  useLocale()
  const [i, setI] = useState(0)
  const step = ONBOARDING_STEPS[i]
  const last = i === ONBOARDING_STEPS.length - 1

  return (
    <View style={styles.cover}>
      <ScreenGradient />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <Mono style={styles.step}>{t('onboarding.step', { n: i + 1, total: ONBOARDING_STEPS.length })}</Mono>
          {!last && (
            <Pressable accessibilityRole="button" onPress={() => onDone(false)} hitSlop={12}>
              <Small style={styles.skip}>{t('onboarding.skip')}</Small>
            </Pressable>
          )}
        </View>

        <View style={styles.body}>
          <Art name={step.art} />
          <Title>{t(step.titleKey)}</Title>
          <Body style={styles.text}>{t(step.bodyKey)}</Body>
        </View>

        <View style={styles.dots}>
          {ONBOARDING_STEPS.map((s, k) => (
            <View key={s.art} style={[styles.dot, k === i && styles.dotOn]} />
          ))}
        </View>
        <Button
          label={last ? t('onboarding.start') : t('onboarding.next')}
          onPress={() => (last ? onDone(true) : setI(i + 1))}
        />
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.bg, zIndex: 10 },
  safe: { flex: 1, padding: space.lg, gap: space.lg },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 },
  step: { color: colors.textSubtle },
  skip: { color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
  body: { flex: 1, justifyContent: 'center', gap: space.lg },
  text: { lineHeight: 26 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { width: 24, backgroundColor: colors.primary },
})
