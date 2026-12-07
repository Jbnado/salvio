import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useEffect, useReducer, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet } from 'react-native';
import { lessonById } from '../../lessons';
import { formatAmount } from '../../lib/format';
import { t, useLocale } from '../../lib/i18n';
import { initialLessonState, type Lesson, type LessonEvent, lessonReducer, type LessonState } from '../../lib/lessonEngine';
import { useProgress } from '../../state/ProgressProvider';
import { Banner, Body, Button, PracticeMark, ProgressBar, Row, Screen, Title } from '../../ui/kit';
import { colors, font } from '../../ui/theme';
import { DEVNET, explorerTx } from '../../wallet/WalletProviders';
import type { ActionResult } from './actions';
import { DoCard } from './cards/DoCard';
import { LearnCard } from './cards/LearnCard';
import { QuizCard } from './cards/QuizCard';

export function LessonPlayer({ lessonId }: { lessonId: string }) {
  const lesson = lessonById(lessonId);
  if (!lesson) {
    return (
      <Screen>
        <Body>{t('lesson.notFound')}</Body>
        <Button label={t('lesson.back')} onPress={() => router.back()} />
      </Screen>
    );
  }
  return <Player lesson={lesson} />;
}

function Player({ lesson }: { lesson: Lesson }) {
  useLocale();
  const { complete } = useProgress();
  const [state, dispatch] = useReducer((s: LessonState, e: LessonEvent) => lessonReducer(lesson, s, e), initialLessonState);
  const [lastTx, setLastTx] = useState<ActionResult | null>(null);
  const saved = useRef(false);

  useEffect(() => {
    if (state.status === 'done' && !saved.current) {
      saved.current = true;
      complete(lesson);
    }
  }, [state.status, lesson, complete]);

  const card = lesson.cards[state.cardIndex];
  const progress = (state.cardIndex + (state.status === 'done' ? 1 : 0)) / lesson.cards.length;

  return (
    <Screen>
      <Row>
        <Pressable accessibilityRole="button" accessibilityLabel={t('lesson.back')} onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="close" size={28} color={colors.textMuted} />
        </Pressable>
        <ProgressBar value={progress} style={styles.flex} />
      </Row>
      <PracticeMark label={t('practice.mark')} />
      <Title>{t(lesson.titleKey)}</Title>

      {lastTx && <TxSuccess result={lastTx} />}

      {state.status === 'done' ? (
        <>
          <Banner tone="success">{t('lesson.complete')}</Banner>
          <Body style={styles.xp}>{t('lesson.xpEarned', { xp: lesson.xp })}</Body>
          <Button label={t('lesson.back')} onPress={() => router.back()} />
        </>
      ) : card.kind === 'learn' ? (
        <>
          <LearnCard textKey={card.textKey} tokenAddress={card.tokenAddress} widget={card.widget} />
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
            if (r.signature || r.simulated) setLastTx(r);
            dispatch({ type: 'ACTION_OK', signature: r.signature });
          }}
          onFailed={(e) => dispatch({ type: 'ACTION_FAILED', error: e.kind })}
        />
      )}
    </Screen>
  );
}

function TxSuccess({ result }: { result: ActionResult }) {
  return (
    <>
      <Banner tone="success">
        {result.simulated
          ? t('do.simulated', { sol: result.simulated.amountSol, usdc: formatAmount(result.simulated.outUsdc) })
          : t('do.success')}
      </Banner>
      {result.signature && (
        <Button kind="ghost" label={t('do.viewTx')} onPress={() => Linking.openURL(explorerTx(result.signature!, DEVNET))} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  xp: { fontSize: font.title, fontWeight: '800', color: colors.primary, textAlign: 'center' },
});
