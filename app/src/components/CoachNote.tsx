import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, Text, View } from 'react-native';
import { t } from '../lib/i18n';
import type { CoachMoment } from '../lib/coach';
import { colors, font, radius, space } from '../ui/theme';

/** Explains a risky moment right where it happens (send / swap), in plain language. */
export function CoachNote({ moment, vars }: { moment: CoachMoment; vars?: Record<string, string | number> }) {
  const blocking = moment === 'insufficient_fee';
  return (
    <View style={[styles.box, blocking && styles.blocking]} accessibilityRole="alert">
      <View style={styles.row}>
        <MaterialIcons name={blocking ? 'block' : 'lightbulb'} size={20} color={blocking ? colors.danger : '#8A6100'} />
        <Text style={styles.title}>{t(`coach.${moment}.title`)}</Text>
      </View>
      <Text style={styles.body}>{t(`coach.${moment}.body`, vars)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.warningSoft, borderRadius: radius.md, padding: space.md, gap: space.xs },
  blocking: { backgroundColor: colors.dangerSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { fontSize: font.body, fontWeight: '700', color: colors.text, flex: 1 },
  body: { fontSize: 15, color: colors.textMuted, lineHeight: 21 },
});
