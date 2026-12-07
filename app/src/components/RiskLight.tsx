import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, Text, View } from 'react-native';
import { t } from '../lib/i18n';
import type { RiskLevel, RiskReason } from '../lib/risk';
import { Card, Perforation, Stamp } from '../ui/kit';
import { colors, family, font, space } from '../ui/theme';

export const RISK_INK: Record<RiskLevel, string> = { green: colors.success, yellow: colors.warning, red: colors.danger };
const ICON = { green: 'verified', yellow: 'error-outline', red: 'dangerous' } as const;

/** The verdict slip: a stamp in the risk ink, the word next to it, and every reason in plain language. */
export function RiskLight({ level, reasons, compact }: { level: RiskLevel; reasons: RiskReason[]; compact?: boolean }) {
  const ink = RISK_INK[level];
  if (compact)
    return (
      <View style={styles.compact} accessibilityLabel={t(`risk.level.${level}`)}>
        <MaterialIcons name={ICON[level]} size={18} color={ink} />
        <Text style={[styles.compactText, { color: ink }]}>{t(`risk.level.${level}`)}</Text>
      </View>
    );
  return (
    <Card style={styles.slip}>
      <View style={styles.head}>
        <Stamp label={t(`risk.level.${level}`)} color={ink} sub="SALVIO" />
        <View style={styles.headText}>
          <Text style={[styles.level, { color: ink }]}>{t(`risk.level.${level}`)}</Text>
          <Text style={styles.meaning}>{t(`risk.meaning.${level}`)}</Text>
        </View>
      </View>
      {reasons.length > 0 && <Perforation />}
      {reasons.map((r) => (
        <View key={r} style={styles.reason}>
          <MaterialIcons name="chevron-right" size={18} color={ink} style={styles.reasonIcon} />
          <Text style={styles.reasonText}>{t(`risk.reason.${r}`)}</Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  slip: { gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  headText: { flex: 1, gap: 2 },
  level: { fontFamily: family.black, fontSize: 22, letterSpacing: -0.3 },
  meaning: { fontFamily: family.regular, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  reason: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  reasonIcon: { marginTop: 2 },
  reasonText: { flex: 1, fontFamily: family.regular, fontSize: 15, lineHeight: 21, color: colors.text },
  compact: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  compactText: { fontFamily: family.bold, fontSize: font.small },
});
