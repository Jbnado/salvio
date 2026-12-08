import { colors } from '../ui/theme'

/** Font files registered with the widget plugin in app.json; the family name is the file name. */
export const WF = {
  word: 'Archivo_700Bold',
  label: 'Archivo_500Medium',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const

export const changeColor = (n: number | null) =>
  n === null ? colors.textSubtle : n >= 0 ? colors.success : colors.danger

/** The paper slip every Salvio widget is printed on. */
export const slip = {
  height: 'match_parent',
  width: 'match_parent',
  backgroundColor: colors.surface,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: colors.border,
  paddingHorizontal: 16,
  paddingVertical: 12,
  flexDirection: 'column',
  justifyContent: 'space-between',
} as const
