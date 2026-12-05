import { StyleSheet, Text, View } from 'react-native';
import { t } from '../lib/i18n';
import type { RiskLevel, RiskReason } from '../lib/risk';

const COLORS: Record<RiskLevel, { bg: string; dot: string }> = {
  green: { bg: '#E8F7EE', dot: '#1F9D55' },
  yellow: { bg: '#FFF6E0', dot: '#D99A00' },
  red: { bg: '#FDECEC', dot: '#D64545' },
};

export function RiskLight({ level, reasons, compact }: { level: RiskLevel; reasons: RiskReason[]; compact?: boolean }) {
  const c = COLORS[level];
  return (
    <View style={[styles.card, { backgroundColor: c.bg }]} accessibilityLabel={t(`risk.level.${level}`)}>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: c.dot }]} />
        <Text style={styles.level}>{t(`risk.level.${level}`)}</Text>
      </View>
      {!compact &&
        reasons.map((r) => (
          <Text key={r} style={styles.reason}>
            • {t(`risk.reason.${r}`)}
          </Text>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  level: { fontSize: 18, fontWeight: '700', color: '#111827' },
  reason: { fontSize: 15, color: '#374151', lineHeight: 21 },
});
