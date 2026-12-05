import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { t } from '../../../lib/i18n';
import { Banner, Body, Card } from '../../../ui/kit';
import { colors, font } from '../../../ui/theme';

type Props = {
  questionKey: string;
  optionKeys: string[];
  explainKey: string;
  wrong: boolean;
  onAnswer(index: number): void;
};

export function QuizCard({ questionKey, optionKeys, explainKey, wrong, onAnswer }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <>
      <Body style={styles.q}>{t(questionKey)}</Body>
      {optionKeys.map((k, i) => (
        <Card
          key={k}
          onPress={() => {
            setPicked(i);
            onAnswer(i);
          }}
          style={wrong && picked === i ? styles.wrong : undefined}
        >
          <Body>{t(k)}</Body>
        </Card>
      ))}
      {wrong && (
        <>
          <Banner tone="danger">{t('quiz.wrong')}</Banner>
          <Body muted>{t(explainKey)}</Body>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  q: { fontSize: font.large, fontWeight: '700', lineHeight: 26 },
  wrong: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
});
