import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { router, Tabs } from 'expo-router'
import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { t, useLocale } from '@/src/lib/i18n'
import { colors, radius } from '@/src/ui/theme'

type IconName = React.ComponentProps<typeof MaterialIcons>['name']
type TabBarProps = { state: { index: number; routes: { name: string }[] } }

/**
 * Five places in one bar: the two tabs (home, explore), the screens that open over them (learn, settings),
 * and the QR reader in the middle, one tap from anywhere.
 */
function SalvioTabBar({ state }: TabBarProps) {
  useLocale()
  const insets = useSafeAreaInsets()
  const current = state.routes[state.index]?.name
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <TabIcon icon="home" label={t('tab.home')} on={current === 'wallet'} onPress={() => router.navigate('/wallet')} />
      <TabIcon icon="school" label={t('tab.learn')} onPress={() => router.push('/learn')} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('scanner.scanQr')}
        onPress={() => router.push({ pathname: '/scan', params: { camera: '1' } })}
        style={({ pressed }) => [styles.plus, pressed && styles.pressed]}
      >
        <MaterialIcons name="qr-code-scanner" size={24} color={colors.onPrimary} />
      </Pressable>
      <TabIcon
        icon="explore"
        label={t('tab.explore')}
        on={current === 'scanner'}
        onPress={() => router.navigate('/scanner')}
      />
      <TabIcon icon="person" label={t('tab.settings')} onPress={() => router.push('/settings')} />
    </View>
  )
}

function TabIcon({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress(): void }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!on }}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
    >
      <MaterialIcons name={icon} size={28} color={on ? colors.text : '#B4B3BE'} />
    </Pressable>
  )
}

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <SalvioTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="wallet" />
      <Tabs.Screen name="scanner" />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingHorizontal: 18,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  tab: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center' },
  plus: {
    width: 72,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  pressed: { opacity: 0.7 },
})
