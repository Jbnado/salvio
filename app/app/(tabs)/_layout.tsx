import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { Tabs } from 'expo-router'
import React from 'react'
import type { ColorValue } from 'react-native'
import { t, useLocale } from '@/src/lib/i18n'
import { colors, family } from '@/src/ui/theme'

type IconName = React.ComponentProps<typeof MaterialIcons>['name']
const icon =
  (name: IconName) =>
  ({ color }: { color: ColorValue }) => <MaterialIcons name={name} size={26} color={color as string} />

export default function TabLayout() {
  useLocale() // re-render labels when the language changes
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: family.semibold, fontSize: 12 },
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="learn" options={{ title: t('tab.learn'), tabBarIcon: icon('school') }} />
      <Tabs.Screen name="scanner" options={{ title: t('tab.scan'), tabBarIcon: icon('qr-code-scanner') }} />
      <Tabs.Screen name="wallet" options={{ title: t('tab.wallet'), tabBarIcon: icon('account-balance-wallet') }} />
      <Tabs.Screen name="settings" options={{ title: t('tab.settings'), tabBarIcon: icon('settings') }} />
    </Tabs>
  )
}
