import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useEffect, useReducer, useRef, useState } from 'react'
import { Linking, Pressable, StyleSheet } from 'react-native'
import { lessonById } from '../../lessons'
import { backOr, returnTo } from '../../lib/nav'
import { formatAmount } from '../../lib/format'
import { t, useLocale } from '../../lib/i18n'
import { clearLessonPosition, loadLessonPosition, resumeIndex, saveLessonPosition } from '../../lib/lessonResume'
import { type ActionId, type Lesson, type LessonEvent, lessonReducer, type LessonState } from '../../lib/lessonEngine'
import { usePracticeMode } from '../../state/practiceMode'
import { useProgress } from '../../state/ProgressProvider'
import { artFor } from '../../ui/art/names'
import { Banner, Body, Button, Card, PracticeMark, ProgressBar, Row, Screen, Small, Title } from '../../ui/kit'
import { colors, font } from '../../ui/theme'
import { DEVNET, explorerTx } from '../../wallet/WalletProviders'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import type { ActionResult } from './actions'
import { DoCard } from './cards/DoCard'
import { LearnCard } from './cards/LearnCard'
import { QuizCard } from './cards/QuizCard'

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const lesson = lessonById(lessonId)
  if (!lesson) {
    return (
      <Screen>
        <Body>{t('lesson.notFound')}</Body>
        <Button label={t('lesson.back')} onPress={() => returnTo('/learn')} />
      </Screen>
    )
  }
  return <ResumingPlayer lesson={lesson} />
}

/** Opens the lesson at the card where it was left, if any. */
function ResumingPlayer({ lesson }: { lesson: Lesson }) {
  const [startAt, setStartAt] = useState<number | null>(null)
  useEffect(() => {
    let alive = true
    loadLessonPosition(lesson.id)
      .catch(() => null)
      .then((saved) => alive && setStartAt(resumeIndex(lesson, saved)))
    return () => {
      alive = false
    }
  }, [lesson])
  if (startAt === null) return <Screen>{null}</Screen>
  return <Player lesson={lesson} startAt={startAt} />
}

function Player({ lesson, startAt }: { lesson: Lesson; startAt: number }) {
  useLocale()
  const { complete } = useProgress()
  const [mode] = usePracticeMode()
  const [state, dispatch] = useReducer(
    (s: LessonState, e: LessonEvent) => lessonReducer(lesson, s, e),
    startAt,
    (cardIndex): LessonState => ({ cardIndex, status: 'idle' }),
  )
  const [lastTx, setLastTx] = useState<ActionResult | null>(null)
  /** The action just finished and the card it was on: its explanation stays for exactly the next card. */
  const [after, setAfter] = useState<{ action: ActionId; atCard: number; practice: boolean } | null>(null)
  const saved = useRef(false)

  useEffect(() => {
    if (state.status === 'done' && !saved.current) {
      saved.current = true
      complete(lesson)
    }
  }, [state.status, lesson, complete])

  // Remember the card on every step; a finished lesson starts over next time.
  const done = state.status === 'done'
  useEffect(() => {
    void (done ? clearLessonPosition(lesson.id) : saveLessonPosition(lesson.id, state.cardIndex)).catch(() => {})
  }, [done, state.cardIndex, lesson.id])

  const card = lesson.cards[state.cardIndex]
  const progress = (state.cardIndex + (state.status === 'done' ? 1 : 0)) / lesson.cards.length

  return (
    <Screen>
      <Row>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('lesson.back')}
          onPress={() => backOr('/learn')}
          hitSlop={12}
        >
          <MaterialIcons name="close" size={28} color={colors.textMuted} />
        </Pressable>
        <ProgressBar value={progress} style={styles.flex} />
      </Row>
      <PracticeMark label={t(mode === 'sim' ? 'practice.mark' : 'practice.mark.devnet')} />
      <Title>{t(lesson.titleKey)}</Title>

      {lastTx && <TxSuccess result={lastTx} />}
      {after &&
        (after.atCard === state.cardIndex - 1 || (state.status === 'done' && after.atCard === state.cardIndex)) && (
          <Card>
            <Row>
              <MaterialIcons name="lightbulb-outline" size={22} color={colors.primary} />
              <Small style={styles.afterTitle}>{t('do.after.title')}</Small>
            </Row>
            <Body>{t(after.practice ? `do.after.practice.${after.action}` : `do.after.${after.action}`)}</Body>
          </Card>
        )}

      {state.status === 'done' ? (
        <>
          <Banner tone="success">{t('lesson.complete')}</Banner>
          <Body style={styles.xp}>{t('lesson.xpEarned', { xp: lesson.xp })}</Body>
          <Button label={t('lesson.back')} onPress={() => returnTo('/learn')} />
        </>
      ) : card.kind === 'learn' ? (
        <>
          <LearnCard
            textKey={card.textKey}
            tokenAddress={card.tokenAddress}
            widget={card.widget}
            art={artFor(lesson.id, state.cardIndex)}
          />
          <Button label={t('common.next')} onPress={() => dispatch({ type: 'NEXT' })} />
        </>
      ) : card.kind === 'quiz' ? (
        <QuizCard
          key={state.cardIndex}
          questionKey={card.questionKey}
          optionKeys={card.optionKeys}
          explainKey={card.explainKey}
          feedbackKeys={card.feedbackKeys}
          status={state.status === 'wrong' || state.status === 'right' ? state.status : 'idle'}
          picked={state.picked}
          ruledOut={state.ruledOut}
          onAnswer={(index) => dispatch({ type: 'ANSWER', index })}
          onNext={() => dispatch({ type: 'NEXT' })}
        />
      ) : (
        <DoCard
          key={state.cardIndex}
          action={card.action}
          promptKey={card.promptKey}
          state={state}
          onStart={() => dispatch({ type: 'ACTION_START' })}
          onOk={(r) => {
            if (r.signature || r.simulated) setLastTx(r)
            setAfter({
              action: card.action,
              atCard: state.cardIndex,
              practice: !!r.practice && card.action !== 'scan_token',
            })
            dispatch({ type: 'ACTION_OK', signature: r.signature })
          }}
          onFailed={(e) => dispatch({ type: 'ACTION_FAILED', error: e.kind })}
        />
      )}
    </Screen>
  )
}

function TxSuccess({ result }: { result: ActionResult }) {
  return (
    <>
      <Banner tone="success">
        {result.simulated
          ? t(result.practice ? 'do.simulated.practice' : 'do.simulated', {
              sol: formatAmount(result.simulated.amountSol),
              usdc: formatAmount(result.simulated.outUsdc),
            })
          : t(result.practice ? 'do.success.practice' : 'do.success')}
      </Banner>
      {result.simulated && <CoinGeckoAttribution />}
      {result.signature && !result.practice && (
        <Button
          kind="ghost"
          label={t('do.viewTx')}
          onPress={() => Linking.openURL(explorerTx(result.signature!, DEVNET))}
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  afterTitle: { fontWeight: '700', color: colors.primary, letterSpacing: 0.3 },
  xp: { fontSize: font.title, fontWeight: '800', color: colors.primary, textAlign: 'center' },
})
