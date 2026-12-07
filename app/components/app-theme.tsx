import { PropsWithChildren } from 'react'
import { DefaultTheme, ThemeProvider } from 'expo-router'
import { colors } from '@/src/ui/theme'

// Salvio is light-only by design (no "dark crypto" look).
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.surface,
    primary: colors.primary,
    text: colors.text,
    border: colors.border,
  },
}

export function AppTheme({ children }: PropsWithChildren) {
  return <ThemeProvider value={theme}>{children}</ThemeProvider>
}
