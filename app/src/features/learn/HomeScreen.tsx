import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { router } from 'expo-router'
import { Alert, Pressable, StyleSheet, View } from 'react-native'
import { LESSONS, REQUIRED_IDS } from '../../lessons'
import { backOr } from '../../lib/nav'
import { getSeeker } from '../../lib/api'
import { formatAmount } from '../../lib/format'
import { t, useLocale } from '../../lib/i18n'
import type { Lesson } from '../../lib/lessonEngine'
import { isLessonUnlocked, isQuizUnlocked, QUIZ_AFTER_LESSON, type Progress } from '../../lib/progress'
import { usePracticeMode } from '../../state/practiceMode'
import { useProgress } from '../../state/ProgressProvider'
import { Banner, Body, Button, Card, Mono, PracticeMark, ProgressBar, Row, Screen, Small, Title } from '../../ui/kit'
import { colors } from '../../ui/theme'

export function HomeScreen() {
  useLocale()
  const { progress, skipToReal } = useProgress()
  const [mode] = usePracticeMode()
  const { account } = useMobileWallet()
  const owner = account?.address.toBase58()
  const seeker = useQuery({
    queryKey: ['seeker', owner],
    queryFn: () => getSeeker(owner!),
    enabled: !!owner,
    staleTime: 3_600_000,
  })
  const isSeeker = seeker.data?.genesis === true

  const requiredDone = REQUIRED_IDS.filter((id) => progress.completed.includes(id)).length
  // Seeker owners get the SKR lesson at the top; everyone else sees it at the end as optional.
  const ordered = isSeeker
    ? [...LESSONS].sort((a, b) => Number(!!b.seekerFeatured) - Number(!!a.seekerFeatured))
    : LESSONS

  const confirmSkip = () =>
    Alert.alert(t('learn.skip'), t('learn.skipConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('learn.skipYes'),
        onPress: () => {
          skipToReal()
          router.push('/wallet')
        },
      },
    ])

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
      <PracticeMark label={t(mode === 'sim' ? 'practice.mark' : 'practice.mark.devnet')} />
      <Title>{t('learn.title')}</Title>
      <Body muted>{t('learn.subtitle')}</Body>
      {isSeeker && <Banner tone="success">{t('seeker.welcome')}</Banner>}
      {seeker.data?.skr != null && <Small>{t('seeker.skrBalance', { amount: formatAmount(seeker.data.skr) })}</Small>}

      <Card>
        <Row style={styles.between}>
          <Body style={styles.bold}>{t('learn.progress', { done: requiredDone, total: REQUIRED_IDS.length })}</Body>
          <Mono bold style={styles.xp}>
            {t('learn.xp', { xp: progress.xp })}
          </Mono>
        </Row>
        <ProgressBar value={requiredDone / REQUIRED_IDS.length} />
      </Card>

      {isQuizUnlocked(progress) ? (
        <Card onPress={() => router.push('/learn/quiz')} style={styles.quiz}>
          <Row>
            <MaterialIcons name="local-fire-department" size={28} color={colors.onPrimary} />
            <View style={styles.flex}>
              <Body style={[styles.bold, styles.onInk]}>{t('quiz.title')}</Body>
              <Small style={styles.onInkSoft}>{t('quiz.homeHint')}</Small>
            </View>
            <MaterialIcons name="arrow-forward" size={22} color={colors.onPrimary} />
          </Row>
        </Card>
      ) : null}

      {ordered.map((lesson) => (
        <LessonRow key={lesson.id} lesson={lesson} featured={isSeeker && !!lesson.seekerFeatured} progress={progress} />
      ))}

      {!isQuizUnlocked(progress) && (
        <Card style={styles.locked}>
          <Row>
            <MaterialIcons name="lock" size={28} color={colors.textSubtle} />
            <View style={styles.flex}>
              <Body style={styles.bold}>{t('quiz.title')}</Body>
              <Small>{t('quiz.lockedHint', { n: REQUIRED_IDS.indexOf(QUIZ_AFTER_LESSON) + 1 })}</Small>
            </View>
          </Row>
        </Card>
      )}

      <Card style={progress.realModeUnlocked ? styles.realOpen : undefined}>
        <Row>
          <MaterialIcons name={progress.realModeUnlocked ? 'lock-open' : 'lock'} size={22} color={colors.realMoney} />
          <Body style={styles.bold}>{t('learn.realMode.title')}</Body>
        </Row>
        <Body muted>
          {progress.realModeUnlocked
            ? t('learn.realMode.unlocked')
            : t('learn.realMode.locked', { count: REQUIRED_IDS.length })}
        </Body>
        {progress.realModeUnlocked ? (
          <Button label={t('learn.realMode.open')} onPress={() => router.push('/wallet')} />
        ) : (
          <Button kind="ghost" label={t('learn.skip')} onPress={confirmSkip} />
        )}
      </Card>
    </Screen>
  )
}

function LessonRow({ lesson, featured, progress }: { lesson: Lesson; featured: boolean; progress: Progress }) {
  const done = progress.completed.includes(lesson.id)
  const unlocked = isLessonUnlocked(progress, REQUIRED_IDS, lesson.id)
  const iconName = done ? 'check-circle' : unlocked ? 'play-circle-filled' : 'lock'
  const iconColor = done ? colors.success : unlocked ? colors.primary : colors.textSubtle
  return (
    <Card
      onPress={unlocked ? () => router.push({ pathname: '/learn/lesson/[id]', params: { id: lesson.id } }) : undefined}
      style={[!unlocked && styles.locked, featured && styles.featured]}
    >
      <Row>
        <MaterialIcons name={iconName} size={28} color={iconColor} />
        <View style={styles.flex}>
          <Body style={styles.bold}>
            {lesson.required ? `${REQUIRED_IDS.indexOf(lesson.id) + 1}. ` : ''}
            {t(lesson.titleKey)}
          </Body>
          <Small>
            {!lesson.required ? `${t('learn.optional')} · ` : ''}
            {done ? t('learn.done') : unlocked ? t('learn.xp', { xp: lesson.xp }) : t('learn.locked')}
          </Small>
        </View>
      </Row>
    </Card>
  )
}

const styles = StyleSheet.create({
  between: { justifyContent: 'space-between' },
  bold: { fontWeight: '700' },
  xp: { fontWeight: '800', color: colors.primary },
  flex: { flex: 1, gap: 2 },
  locked: { opacity: 0.55 },
  featured: { borderColor: colors.success, borderWidth: 1.5 },
  realOpen: { backgroundColor: colors.realMoneySoft },
  quiz: { backgroundColor: colors.primary },
  onInk: { color: colors.onPrimary },
  onInkSoft: { color: colors.primarySoft },
})
