/*
 * DIRECTION CONTRACT (seed ec4b70c4)
 * THESIS: Salvio is the receipt you get before money moves. Every answer is a slip of paper:
 *   what will happen, what it costs, and a verdict stamped in ink.
 * OWN-WORLD: a bank counter in daylight. Cool blue-grey counter, white paper slips with
 *   perforated dividers and a torn edge, ink-black type, rubber-stamp inks for verdicts.
 * STORY: practice slips say TREINO/DEVNET; real money always carries a dark security band.
 * FIRST VIEWPORT: one slip, one verdict, one action. Numbers in a mono face, like a till printout.
 * FORM: Archivo (grotesque, wide, sturdy) for words; JetBrains Mono for amounts, addresses, data.
 *   Square-ish paper (small radii), one soft shadow; stamps are the only rotated element.
 * FINISH: green/amber/red are stamp inks with a word next to them, never color alone.
 */

export const colors = {
  /** The counter the slips sit on. */
  bg: '#E9EEF2',
  /** Paper. */
  surface: '#FFFFFF',
  /** Perforation, dividers, input outlines. */
  border: '#C5D0D9',
  text: '#0E1A24',
  textMuted: '#3A4A57',
  textSubtle: '#56636E',
  /** Stamp ink: ultramarine. */
  primary: '#1F3FD1',
  primarySoft: '#E3E8FB',
  onPrimary: '#FFFFFF',
  success: '#0F7A43',
  successSoft: '#E0F2E8',
  warning: '#9A5B00',
  warningSoft: '#FAEDD5',
  danger: '#C2261F',
  dangerSoft: '#FBE4E1',
  /** Security band for mainnet (real money): banknote green with a gold line. */
  realMoney: '#12352D',
  realMoneyText: '#F2E3B3',
  realMoneySoft: '#E5EFEA',
  /** Practice (Devnet) watermark ink. */
  practice: '#7A8B99',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 4, md: 6, lg: 8, pill: 999 } as const;
export const font = { small: 13, body: 16, large: 18, title: 28, hero: 34 } as const;

/** Custom fonts on Android ignore fontWeight: each weight is its own family. */
export const family = {
  regular: 'Archivo_400Regular',
  medium: 'Archivo_500Medium',
  semibold: 'Archivo_600SemiBold',
  bold: 'Archivo_700Bold',
  black: 'Archivo_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

/** Picks the Archivo file for a fontWeight, so `fontWeight: '700'` styles keep working with the custom font. */
export function familyFor(weight: string | number | undefined): string {
  const w = Number(weight === 'bold' ? 700 : weight === 'normal' || weight === undefined ? 400 : weight);
  if (w >= 800) return family.black;
  if (w >= 700) return family.bold;
  if (w >= 600) return family.semibold;
  if (w >= 500) return family.medium;
  return family.regular;
}

/** One soft paper shadow: offset down, blurred. */
export const paperShadow = {
  shadowColor: '#0E1A24',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 6,
  elevation: 2,
} as const;
