import { PortalHost } from '@rn-primitives/portal'
import { useFonts } from 'expo-font'
import {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
} from '@expo-google-fonts/archivo'
import { JetBrainsMono_500Medium, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { useCallback } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { View } from 'react-native'
import { AppSplashController } from '@/components/app-splash-controller'
import { DailySetup } from '@/src/background/DailySetup'
import { OnboardingGate } from '@/src/features/onboarding/OnboardingGate'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_800ExtraBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  })

  const onLayoutRootView = useCallback(async () => {
    if (loaded) await SplashScreen.hideAsync()
  }, [loaded])

  if (!loaded) return null

  return (
    <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <AppProviders>
        <AppSplashController />
        <DailySetup />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          {/* Opened from the home (learning card, avatar), over the tab bar. */}
          <Stack.Screen name="learn" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="scan" options={{ presentation: 'modal' }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        <OnboardingGate />
        <StatusBar style="dark" />
      </AppProviders>
      <PortalHost />
    </View>
  )
}
