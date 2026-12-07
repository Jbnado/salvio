import { act, renderHook } from '@testing-library/react-native'
import { createSharedState } from './sharedState'

describe('createSharedState', () => {
  it('keeps one value and tells every subscriber when it changes', () => {
    const s = createSharedState('a')
    const seen: string[] = []
    const off = s.subscribe((v) => seen.push(v))
    s.set('b')
    off()
    s.set('c')
    expect(s.get()).toBe('c')
    expect(seen).toEqual(['b'])
  })

  it('redraws every component using it, including ones mounted before the change', async () => {
    const s = createSharedState(1)
    const one = await renderHook(() => s.use())
    const two = await renderHook(() => s.use())
    await act(() => s.set(2))
    expect(one.result.current).toBe(2)
    expect(two.result.current).toBe(2)
  })

  it('a component mounted after a change starts with the new value', async () => {
    const s = createSharedState(1)
    s.set(5)
    expect((await renderHook(() => s.use())).result.current).toBe(5)
  })
})
