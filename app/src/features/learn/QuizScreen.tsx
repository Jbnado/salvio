import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import { RiskLight } from '../../components/RiskLight'
import { returnTo } from '../../lib/nav'
import { getQuiz } from '../../lib/api'
import { t, useLocale } from '../../lib/i18n'
import { clueLines, gradeGuess, guessFeedbackKey, hypeLines, quizResult } from '../../lib/quiz'
import type { RiskLevel } from '../../lib/risk'
import { Banner, Body, Button, Card, Mono, Perforation, ProgressBar, Row, Screen, Small, Title } from '../../ui/kit'
import { colors, font } from '../../ui/theme'
import { useMoney } from '../../state/currency'

const GUESSES: { level: RiskLevel; color: string }[] = [
  { level: 'green', color: colors.success },
  { level: 'yellow', color: colors.warning },
  { level: 'red', color: colors.danger },
]

/** "Trap or not?": tokens trending on Solana right now. Guess the risk light from the hype, then see why. */
export function QuizScreen() {
  useMoney() // the clues quote amounts in the chosen currency
  useLocale()
  const q = useQuery({ queryKey: ['quiz'], queryFn: getQuiz, staleTime: 600_000 })
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<boolean[]>([])
  const [guess, setGuess] = useState<RiskLevel | null>(null)

  const restart = () => {
    setIndex(0)
    setAnswers([])
    setGuess(null)
    void q.refetch()
  }

  if (q.isLoading)
    return (
      <Shell>
        <Body muted>{t('common.loading')}</Body>
      </Shell>
    )
  if (!q.data?.length)
    return (
      <Shell>
        <Banner tone="danger">{t('quiz.error')}</Banner>
        <Button label={t('quiz.retry')} onPress={restart} />
      </Shell>
    )

  const tokens = q.data
  if (index >= tokens.length) {
    const r = quizResult(answers)
    return (
      <Shell>
        <Card torn>
          <Mono bold style={styles.score}>
            {r.right}/{r.total}
          </Mono>
          <Body style={styles.bold}>{t('quiz.result.score', { right: r.right, total: r.total })}</Body>
          <Perforation />
          <Body>{t(r.messageKey)}</Body>
        </Card>
        <Body muted>{t('quiz.result.takeaway')}</Body>
        <Button label={t('quiz.again')} onPress={restart} />
        <Button kind="ghost" label={t('quiz.back')} onPress={() => returnTo('/learn')} />
      </Shell>
    )
  }

  const token = tokens[index]
  const graded = guess ? gradeGuess(token, guess) : null

  return (
    <Shell>
      <ProgressBar value={index / tokens.length} />
      <Small>{t('quiz.counter', { n: index + 1, total: tokens.length })}</Small>
      <Card>
        <Row>
          {token.imageUrl ? (
            <Image source={{ uri: token.imageUrl }} style={styles.logo} />
          ) : (
            <View style={[styles.logo, styles.noLogo]} />
          )}
          <View style={styles.flex}>
            <Body style={styles.symbol}>{token.symbol}</Body>
            <Small>{token.name}</Small>
          </View>
        </Row>
        <Perforation />
        <Small style={styles.label}>{t('quiz.hypeTitle')}</Small>
        {hypeLines(token).map((l) => (
          <Body key={l.key}>{t(l.key, l.vars)}</Body>
        ))}
        <Perforation />
        <Small style={styles.label}>{t('quiz.cluesTitle')}</Small>
        {clueLines(token).map((l) => (
          <View key={l.key} style={styles.clue}>
            <MaterialIcons name="search" size={18} color={colors.textMuted} style={styles.clueIcon} />
            <Body style={styles.flex}>{t(l.key, l.vars)}</Body>
          </View>
        ))}
        <CoinGeckoAttribution />
      </Card>

      {!graded ? (
        <>
          <Rules />
          <Body style={styles.symbol}>{t('quiz.ask')}</Body>
          <Row>
            {GUESSES.map((g) => (
              <Button
                key={g.level}
                label={t(`quiz.guess.${g.level}`)}
                onPress={() => setGuess(g.level)}
                style={[styles.flex, { backgroundColor: g.color, borderColor: g.color }]}
              />
            ))}
          </Row>
        </>
      ) : (
        <>
          <Banner tone={graded.correct ? 'success' : 'danger'}>
            {t(graded.correct ? 'quiz.right' : 'quiz.wrong')}
          </Banner>
          <Body>{t(guessFeedbackKey(guess!, graded.level))}</Body>
          <RiskLight level={graded.level} reasons={graded.reasons} />
          <Row>
            <Button
              kind="secondary"
              label={t('quiz.scan')}
              style={styles.flex}
              onPress={() => router.push({ pathname: '/scan', params: { address: token.address } })}
            />
            <Button
              label={t('quiz.next')}
              style={styles.flex}
              onPress={() => {
                setAnswers((a) => [...a, graded.correct])
                setGuess(null)
                setIndex((i) => i + 1)
              }}
            />
          </Row>
        </>
      )}
    </Shell>
  )
}

/** The light's rules, one tap away: the quiz is about reading clues, not guessing. */
function Rules() {
  const [open, setOpen] = useState(false)
  return (
    <Card>
      <Pressable accessibilityRole="button" onPress={() => setOpen((o) => !o)} style={styles.rulesHead}>
        <MaterialIcons name="rule" size={22} color={colors.primary} />
        <Body style={[styles.flex, styles.bold]}>{t('quiz.rules.title')}</Body>
        <Small style={styles.link}>{t(open ? 'quiz.rules.hide' : 'quiz.rules.show')}</Small>
      </Pressable>
      {open && (
        <>
          <Perforation />
          <Body style={{ color: colors.danger }}>{t('quiz.rules.red')}</Body>
          <Body style={{ color: colors.warning }}>{t('quiz.rules.yellow')}</Body>
          <Body style={{ color: colors.success }}>{t('quiz.rules.green')}</Body>
          <Small>{t('quiz.rules.established')}</Small>
        </>
      )}
    </Card>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Screen>
      <Title>{t('quiz.title')}</Title>
      <Body muted>{t('quiz.subtitle')}</Body>
      {children}
    </Screen>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  symbol: { fontWeight: '800', fontSize: font.large },
  bold: { fontWeight: '700' },
  label: { fontWeight: '700', letterSpacing: 0.3 },
  clue: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  clueIcon: { marginTop: 3 },
  rulesHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  link: { color: colors.primary, fontWeight: '700' },
  score: { fontSize: 44, lineHeight: 52, letterSpacing: -1.5, color: colors.primary },
  logo: { width: 44, height: 44, borderRadius: 22 },
  noLogo: { backgroundColor: colors.border },
})
