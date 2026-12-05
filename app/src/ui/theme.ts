/** Provisional light palette. The Task 7 design pass replaces these values; screens only use tokens from here. */
export const colors = {
  bg: '#FAFAF7',
  surface: '#FFFFFF',
  text: '#111827',
  textMuted: '#4B5563',
  textSubtle: '#6B7280',
  border: '#E5E7EB',
  primary: '#4F46E5',
  primarySoft: '#EEF2FF',
  onPrimary: '#FFFFFF',
  success: '#1F9D55',
  successSoft: '#E8F7EE',
  warning: '#D99A00',
  warningSoft: '#FFF6E0',
  danger: '#D64545',
  dangerSoft: '#FDECEC',
  realMoney: '#B45309',
  realMoneySoft: '#FEF3C7',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const font = { small: 13, body: 16, large: 18, title: 24, hero: 30 } as const;
