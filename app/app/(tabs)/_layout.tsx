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
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: family.semibold, fontSize: 12 },
      }}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="wallet" options={{ title: t('tab.home'), tabBarIcon: icon('home') }} />
      <Tabs.Screen name="scanner" options={{ title: t('tab.explore'), tabBarIcon: icon('explore') }} />
      {/* Reached from the home (learning card, avatar): routes and deep links stay, the tab bar gets simpler. */}
      <Tabs.Screen name="learn" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  )
}
