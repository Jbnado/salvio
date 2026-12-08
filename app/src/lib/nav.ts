import { router, type Href } from 'expo-router'

type Nav = { canGoBack(): boolean; back(): void; replace(to: Href): void; dismissTo(to: Href): void }

/** Back when there is a screen behind; otherwise open `fallback`, so a back button never does nothing. */
export function backOr(fallback: Href, nav: Nav = router): void {
  if (nav.canGoBack()) nav.back()
  else nav.replace(fallback)
}

/**
 * For buttons that name their destination ("Back to lessons"): go to `to` whatever is behind. Pops back to it when it
 * is in the stack, otherwise replaces the current screen with it.
 */
export function returnTo(to: Href, nav: Nav = router): void {
  nav.dismissTo(to)
}
