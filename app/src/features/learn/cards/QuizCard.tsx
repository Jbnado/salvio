import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { StyleSheet, View } from 'react-native'
import { t } from '../../../lib/i18n'
import { Banner, Body, Button, Card } from '../../../ui/kit'
import { colors, font, space } from '../../../ui/theme'

type Props = {
  questionKey: string
  optionKeys: string[]
  explainKey: string
  /** One story per option: what happens if you pick it. */
  feedbackKeys?: string[]
  status: 'idle' | 'wrong' | 'right'
  picked?: number
  /** Wrong options already tried: the latest stays to show why; older ones are gone. */
  ruledOut?: number[]
  onAnswer(index: number): void
  onNext(): void
}

/** A question with immediate feedback: the picked option turns green or red and its story appears right under it. */
export function QuizCard({
  questionKey,
  optionKeys,
  explainKey,
  feedbackKeys,
  status,
  picked,
  ruledOut = [],
  onAnswer,
  onNext,
}: Props) {
  const answered = status !== 'idle' && picked !== undefined
  const right = status === 'right'
  const story = answered ? t(feedbackKeys?.[picked] ?? explainKey) : null
  return (
    <>
      <Body style={styles.q}>{t(questionKey)}</Body>
      {optionKeys.map((k, i) => {
        const isPicked = answered && picked === i
        if (ruledOut.includes(i) && !isPicked) return null
        const locked = right || ruledOut.includes(i)
        const ink = isPicked ? (right ? colors.success : colors.danger) : null
        return (
          <View key={k} style={styles.option}>
            <Card
              onPress={locked ? undefined : () => onAnswer(i)}
              style={[
                isPicked && { backgroundColor: right ? colors.successSoft : colors.dangerSoft },
                right && !isPicked && styles.faded,
              ]}
            >
              <View style={styles.row}>
                <MaterialIcons
                  name={isPicked ? (right ? 'check-circle' : 'cancel') : 'radio-button-unchecked'}
                  size={24}
                  color={ink ?? colors.textSubtle}
                />
                <Body style={[styles.flex, isPicked && styles.bold, isPicked && !right && styles.struck]}>{t(k)}</Body>
              </View>
            </Card>
            {isPicked && story && (
              <View accessibilityLiveRegion="polite">
                <Banner tone={right ? 'success' : 'danger'}>
                  {right ? t('lesson.quiz.right') : t('lesson.quiz.wrong')}
                </Banner>
                <Body style={styles.story}>{story}</Body>
                {right && feedbackKeys && (
                  <Body muted style={styles.story}>
                    {t(explainKey)}
                  </Body>
                )}
              </View>
            )}
          </View>
        )
      })}
      {right && <Button label={t('common.next')} onPress={onNext} />}
    </>
  )
}

const styles = StyleSheet.create({
  q: { fontSize: font.large, fontWeight: '700', lineHeight: 26 },
  option: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  faded: { opacity: 0.55 },
  struck: { textDecorationLine: 'line-through' },
  story: { paddingHorizontal: space.xs, marginTop: space.sm, lineHeight: 23 },
})
