/*
 * DIRECTION CONTRACT (seed ec4b70c4, palette C "Solana sobrio")
 * THESIS: Salvio is the receipt you get before money moves. Every answer is a slip of paper:
 *   what will happen, what it costs, and a verdict stamped in ink.
 * OWN-WORLD: a calm sage counter, white paper slips, deep forest-green ink and stamps;
 *   Solana's green and violet appear as print colors in the drawings, never as UI chrome.
 * STORY: practice slips say TREINO/DEVNET; real money always carries a dark violet security band.
 * FIRST VIEWPORT: one slip, one verdict, one action. Numbers in a mono face, like a till printout.
 * FORM: Archivo for words; JetBrains Mono for amounts, addresses, data. Small radii, one soft shadow.
 * FINISH: green/amber/red are stamp inks with a word next to them, never color alone.
 */

export const colors = {
  /** The counter the slips sit on: pale sage. */
  bg: '#EEF3EF',
  /** Paper. */
  surface: '#FFFFFF',
  /** Perforation, dividers, input outlines. */
  border: '#C9D6CE',
  text: '#0F2A22',
  textMuted: '#3B5249',
  textSubtle: '#566B62',
  /** Stamp ink and primary actions: forest green. */
  primary: '#0F3B2E',
  primarySoft: '#DCE9E1',
  onPrimary: '#FFFFFF',
  success: '#0B7A4B',
  successSoft: '#D9F2E5',
  warning: '#9A5B00',
  warningSoft: '#FAEDD5',
  danger: '#C2261F',
  dangerSoft: '#FBE4E1',
  /** Security band for mainnet (real money): deep violet with a mint line, unlike any practice screen. */
  realMoney: '#24124A',
  realMoneyText: '#C9F7E3',
  realMoneySoft: '#EEE8FB',
  /** Practice (Devnet) watermark ink. */
  practice: '#71857B',
  /** Print colors for the drawings only (Solana green and violet). */
  printGreen: '#14F195',
  printViolet: '#9945FF',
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
