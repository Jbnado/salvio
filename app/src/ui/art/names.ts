/** One drawing per learn card. Kept apart from the SVG so tests can check coverage without rendering. */
export const ART = {
  'wallet.0': 'keys',
  'wallet.1': 'address',
  'prices.0': 'price',
  'prices.1': 'longtail',
  'prices.2': 'swing',
  'prices.3': 'timemachine',
  'coingecko.0': 'sources',
  'coingecko.1': 'onchain',
  'coingecko.2': 'everywhere',
  'receive.0': 'qr',
  'receive.1': 'fee',
  'receive.2': 'account',
  'risk.0': 'trap',
  'risk.1': 'magnifier',
  'risk.4': 'light',
  'risk.5': 'quiz',
  'send.0': 'send',
  'send.1': 'poison',
  'swap.0': 'swap',
  'swap.1': 'dexes',
  'swap.2': 'slippage',
  'stablecoins.0': 'stable',
  'stablecoins.1': 'world',
  'skr.0': 'seeker',
  'skr.1': 'stake',
  'skr.2': 'fake',
} as const

/** Drawings outside the lessons (first-launch onboarding). */
export const EXTRA_ART = ['onb_learn', 'onb_light', 'onb_real'] as const

export type ArtName = (typeof ART)[keyof typeof ART] | (typeof EXTRA_ART)[number]

export function artFor(lessonId: string, cardIndex: number): ArtName | null {
  return (ART as Record<string, ArtName>)[`${lessonId}.${cardIndex}`] ?? null
}
