import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { StyleSheet, Text, View } from 'react-native'
import { t } from '../lib/i18n'
import type { RiskLevel, RiskReason } from '../lib/risk'
import { Card } from '../ui/kit'
import { colors, family, font, radius, space } from '../ui/theme'

export const RISK_INK: Record<RiskLevel, string> = { green: colors.success, yellow: colors.warning, red: colors.danger }
const ICON = { green: 'check', yellow: 'priority-high', red: 'close' } as const
const SOFT: Record<RiskLevel, string> = {
  green: colors.successSoft,
  yellow: colors.warningSoft,
  red: colors.dangerSoft,
}

/** The verdict slip: a stamp in the risk ink, the word next to it, and every reason in plain language. */
export function RiskLight({ level, reasons, compact }: { level: RiskLevel; reasons: RiskReason[]; compact?: boolean }) {
  const ink = RISK_INK[level]
  if (compact)
    return (
      <View style={styles.compact} accessibilityLabel={t(`risk.level.${level}`)}>
        <MaterialIcons name={ICON[level]} size={18} color={ink} />
        <Text style={[styles.compactText, { color: ink }]}>{t(`risk.level.${level}`)}</Text>
      </View>
    )
  return (
    <Card style={styles.slip}>
      <View style={[styles.head, { backgroundColor: SOFT[level] }]}>
        <View style={[styles.icon, { backgroundColor: ink }]}>
          <MaterialIcons name={ICON[level]} size={22} color={colors.onPrimary} />
        </View>
        <View style={styles.headText}>
          <Text style={[styles.level, { color: ink }]}>{t(`risk.level.${level}`)}</Text>
          <Text style={styles.meaning}>{t(`risk.meaning.${level}`)}</Text>
        </View>
      </View>
      {reasons.map((r) => (
        <View key={r} style={styles.reason}>
          <View style={[styles.dot, { backgroundColor: ink }]} />
          <Text style={styles.reasonText}>{t(`risk.reason.${r}`)}</Text>
        </View>
      ))}
    </Card>
  )
}

const styles = StyleSheet.create({
  slip: { gap: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headText: { flex: 1, gap: 2 },
  level: { fontFamily: family.bold, fontSize: 17 },
  meaning: { fontFamily: family.regular, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  reason: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingHorizontal: space.xs },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  reasonText: { flex: 1, fontFamily: family.regular, fontSize: 15, lineHeight: 21, color: colors.text },
  compact: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  compactText: { fontFamily: family.bold, fontSize: font.small },
})
