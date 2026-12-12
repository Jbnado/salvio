/*
 * DIRECTION: a light, soft wallet. White and lilac grounds with a blush-to-lilac gradient at the top,
 * violet as the single action color, big centered numbers, rounded tiles and cards.
 * STORY: practice screens carry a violet TREINO pill; real money always carries the dark "Dinheiro real" pill.
 * FINISH: green/amber/red are risk and change inks with a word next to them, never color alone.
 */

export const colors = {
  /** Screen background under the top gradient: near-white with a lilac cast. */
  bg: '#FBF9FD',
  /** Cards. */
  surface: '#FFFFFF',
  /** Soft tiles: action squares, inputs, secondary buttons. */
  tile: '#F5F4F8',
  /** Hairlines and dividers. */
  border: '#ECEAF1',
  text: '#121216',
  textMuted: '#55545F',
  textSubtle: '#6E6D7A',
  /** The one action color: violet. */
  primary: '#7B3FF2',
  primaryLight: '#9B6BFF',
  primarySoft: '#EEE6FF',
  onPrimary: '#FFFFFF',
  /** Green, amber and red stay as risk and change inks only, always next to a word. */
  success: '#1B8F55',
  successSoft: '#E3F7EC',
  warning: '#A86200',
  warningSoft: '#FFF2DB',
  danger: '#D22F35',
  dangerSoft: '#FDE8E8',
  /** Real money (mainnet): a dark pill, never shown on practice screens. */
  realMoney: '#16121F',
  realMoneyText: '#FFFFFF',
  realMoneySoft: '#F1EEF7',
  /** Practice (Devnet) mark. */
  practice: '#7B3FF2',
  /** Top-of-screen gradient: blush into lilac into the background. */
  gradTop: '#FBEFF6',
  gradMid: '#F3EEFF',
  /** Print colors for the drawings only (Solana green and violet). */
  printGreen: '#14F195',
  printViolet: '#9945FF',
} as const

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const
export const radius = { sm: 8, md: 16, lg: 24, pill: 999 } as const
export const font = { small: 13, body: 16, large: 18, title: 28, hero: 34 } as const

/** Custom fonts on Android ignore fontWeight: each weight is its own family. */
export const family = {
  regular: 'Archivo_400Regular',
  medium: 'Archivo_500Medium',
  semibold: 'Archivo_600SemiBold',
  bold: 'Archivo_700Bold',
  black: 'Archivo_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const

/** Picks the Archivo file for a fontWeight, so `fontWeight: '700'` styles keep working with the custom font. */
export function familyFor(weight: string | number | undefined): string {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : weight)
  if (w >= 800) return family.black
  if (w >= 700) return family.bold
  if (w >= 600) return family.semibold
  if (w >= 500) return family.medium
  return family.regular
}

/** One soft card shadow: low, wide and faintly violet. */
export const paperShadow = {
  shadowColor: '#281450',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.07,
  shadowRadius: 16,
  elevation: 2,
} as const
