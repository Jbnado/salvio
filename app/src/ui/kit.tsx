import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, family, familyFor, font, paperShadow, radius, space } from './theme'

/** Maps fontWeight to the matching Archivo file (custom fonts ignore fontWeight on Android). */
function ink(...styles: StyleProp<TextStyle>[]): TextStyle {
  const flat = StyleSheet.flatten(styles) ?? {}
  if (flat.fontFamily) return flat
  const { fontWeight, ...rest } = flat
  return { ...rest, fontFamily: familyFor(fontWeight) }
}

export function Screen({
  children,
  scroll = true,
  style,
}: PropsWithChildren<{ scroll?: boolean; style?: StyleProp<ViewStyle> }>) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenGradient />
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, style]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, style]}>{children}</View>
      )}
    </SafeAreaView>
  )
}

/** The blush-to-lilac wash behind the top of every screen. */
export function ScreenGradient() {
  return (
    <LinearGradient
      colors={[colors.gradTop, colors.gradMid, colors.bg]}
      locations={[0, 0.35, 0.7]}
      style={styles.gradient}
      pointerEvents="none"
    />
  )
}

export function Title({ children, style }: PropsWithChildren<{ style?: StyleProp<TextStyle> }>) {
  return <Text style={ink(styles.title, style)}>{children}</Text>
}

export function Body({ children, muted, style }: PropsWithChildren<{ muted?: boolean; style?: StyleProp<TextStyle> }>) {
  return <Text style={ink(styles.body, muted && styles.muted, style)}>{children}</Text>
}

export function Small({ children, style }: PropsWithChildren<{ style?: StyleProp<TextStyle> }>) {
  return <Text style={ink(styles.small, style)}>{children}</Text>
}

/** Amounts, addresses and data: printed like a till receipt. */
export function Mono({ children, style, bold }: PropsWithChildren<{ style?: StyleProp<TextStyle>; bold?: boolean }>) {
  return <Text style={[styles.mono, bold && styles.monoBold, style]}>{children}</Text>
}

/** A paper slip on the counter. `torn` gives it the zigzag edge of a receipt torn off the roll. */
export function Card({
  children,
  style,
  onPress,
  torn,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; onPress?: () => void; torn?: boolean }>) {
  const edge = null
  if (onPress)
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.card, torn && styles.tornPad, pressed && styles.pressedCard, style]}
      >
        {children}
        {edge}
      </Pressable>
    )
  return (
    <View style={[styles.card, torn && styles.tornPad, style]}>
      {children}
      {edge}
    </View>
  )
}

/** Hairline between parts of a card. */
export function Perforation({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[styles.perforation, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  )
}

type ButtonKind = 'primary' | 'secondary' | 'danger' | 'ghost'

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  icon,
  style,
}: {
  label: string
  onPress?: () => void
  kind?: ButtonKind
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const k = buttonKinds[kind]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: k.bg, borderColor: k.border },
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={k.fg} /> : icon}
      <Text style={[styles.buttonText, { color: k.fg }, kind === 'ghost' && styles.ghostText]}>{label}</Text>
    </Pressable>
  )
}

/** A small selectable pill: currency picker, chart range. */
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  )
}

export function Row({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.row, style]}>{children}</View>
}

export function ProgressBar({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <View
      style={[styles.track, style]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: pct }}
    >
      <View style={[styles.bar, { width: `${pct}%` }]} />
    </View>
  )
}

type Tone = 'info' | 'success' | 'warning' | 'danger' | 'real'
type IconName = ComponentProps<typeof MaterialIcons>['name']

/** One message per decision: an icon and a sentence, never color alone. */
export function Banner({ children, tone = 'info' }: PropsWithChildren<{ tone?: Tone }>) {
  const t = bannerTones[tone]
  if (tone === 'real')
    return (
      <View style={styles.band} accessibilityRole="summary">
        <MaterialIcons name="lock" size={14} color={colors.realMoneyText} />
        <Text style={styles.bandText}>{children}</Text>
      </View>
    )
  return (
    <View
      style={[styles.banner, { backgroundColor: t.bg }]}
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
    >
      <MaterialIcons name={t.icon} size={20} color={t.fg} style={styles.bannerIcon} />
      <Text style={[styles.bannerText, { color: t.fg }]}>{children}</Text>
    </View>
  )
}

/** Practice slips carry this mark: nothing here is real money. */
export function PracticeMark({ label }: { label: string }) {
  return (
    <View style={styles.practice}>
      <Text style={styles.practiceText}>{label}</Text>
    </View>
  )
}

const buttonKinds: Record<ButtonKind, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
  secondary: { bg: colors.tile, fg: colors.text, border: colors.tile },
  danger: { bg: colors.danger, fg: colors.onPrimary, border: colors.danger },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
}

const bannerTones: Record<Exclude<Tone, 'real'>, { bg: string; fg: string; icon: IconName }> & {
  real: { bg: string; fg: string; icon: IconName }
} = {
  info: { bg: colors.primarySoft, fg: colors.primary, icon: 'info-outline' },
  success: { bg: colors.successSoft, fg: colors.success, icon: 'check-circle-outline' },
  warning: { bg: colors.warningSoft, fg: colors.warning, icon: 'error-outline' },
  danger: { bg: colors.dangerSoft, fg: colors.danger, icon: 'report-gmailerrorred' },
  real: { bg: colors.realMoney, fg: colors.realMoneyText, icon: 'lock' },
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  gradient: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
  content: { padding: space.xl, gap: space.lg, flexGrow: 1 },
  fill: { flex: 1 },
  title: { fontSize: font.title, fontWeight: '800', color: colors.text, letterSpacing: -0.8, lineHeight: 34 },
  body: { fontSize: font.body, color: colors.text, lineHeight: 23 },
  muted: { color: colors.textMuted },
  small: { fontSize: font.small, color: colors.textSubtle, lineHeight: 18 },
  mono: { fontFamily: family.mono, fontSize: font.body, color: colors.text, letterSpacing: -0.2 },
  monoBold: { fontFamily: family.monoBold },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18, gap: space.sm, ...paperShadow },
  tornPad: {},
  perforation: { height: 1, backgroundColor: colors.border, marginVertical: space.xs },
  pressed: { opacity: 0.86, transform: [{ translateY: 1 }] },
  pressedCard: { opacity: 0.92 },
  disabled: { opacity: 0.4 },
  button: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    paddingVertical: 12,
    paddingHorizontal: space.xl,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  buttonText: { fontSize: font.body, fontFamily: family.bold, letterSpacing: 0.1 },
  ghostText: {},
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.tile,
    backgroundColor: colors.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { fontFamily: family.semibold, fontSize: 14, color: colors.text },
  chipTextOn: { color: colors.onPrimary },
  track: { height: 8, backgroundColor: colors.border, borderRadius: radius.pill, overflow: 'hidden' },
  bar: { height: 8, backgroundColor: colors.primary, borderRadius: radius.pill },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.md,
  },
  bannerIcon: { marginTop: 1 },
  bannerText: { flex: 1, fontSize: 15, lineHeight: 21, fontFamily: family.semibold },
  band: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.realMoney,
    paddingVertical: 6,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
  },
  bandText: { color: colors.realMoneyText, fontFamily: family.semibold, fontSize: 12, letterSpacing: 0.2 },
  practice: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 5,
  },
  practiceText: { color: colors.practice, fontFamily: family.bold, fontSize: 12, letterSpacing: 0.4 },
})
