import * as Haptics from 'expo-haptics'

import type { RiskLevel } from './risk'

export type Buzz = 'success' | 'warning' | 'danger'

const PATTERN = {
  success: Haptics.NotificationFeedbackType.Success,
  warning: Haptics.NotificationFeedbackType.Warning,
  danger: Haptics.NotificationFeedbackType.Error,
} as const

/** The verdict is felt before it is read: a clean tap for green, a double for yellow, a hard stop for red. */
export const buzzForRisk = (level: RiskLevel): Buzz =>
  level === 'green' ? 'success' : level === 'yellow' ? 'warning' : 'danger'

/** Fire and forget: a phone that cannot vibrate must never break a screen. */
export function buzz(kind: Buzz): void {
  void Haptics.notificationAsync(PATTERN[kind]).catch(() => {})
}
