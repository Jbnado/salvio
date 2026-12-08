import { backOr, returnTo } from './nav'

function fakeRouter(canGoBack: boolean) {
  const calls: string[] = []
  return {
    calls,
    canGoBack: () => canGoBack,
    back: () => void calls.push('back'),
    replace: (to: unknown) => void calls.push(`replace ${String(to)}`),
    dismissTo: (to: unknown) => void calls.push(`dismissTo ${String(to)}`),
  }
}

describe('backOr', () => {
  it('goes back when there is a screen behind', () => {
    const r = fakeRouter(true)
    backOr('/learn', r)
    expect(r.calls).toEqual(['back'])
  })

  it('opens the fallback when the screen was opened alone (a link, or the app restored after the wallet)', () => {
    const r = fakeRouter(false)
    backOr('/learn', r)
    expect(r.calls).toEqual(['replace /learn'])
  })
})

describe('returnTo', () => {
  it('goes to the named screen even when another screen is behind (a lesson opened from the home card)', () => {
    const r = fakeRouter(true)
    returnTo('/learn', r)
    expect(r.calls).toEqual(['dismissTo /learn'])
  })
})
