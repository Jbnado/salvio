import { router, type Href } from 'expo-router'

type Nav = { canGoBack(): boolean; back(): void; replace(to: Href): void }

/**
 * Back, or to `fallback` when nothing is behind this screen: it was opened from a link, a notification, or the
 * app was restored after the person approved something in their wallet. A bare router.back() does nothing there.
 */
export function backOr(fallback: Href, nav: Nav = router): void {
  if (nav.canGoBack()) nav.back()
  else nav.replace(fallback)
}
