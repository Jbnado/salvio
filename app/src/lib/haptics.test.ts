import * as Haptics from 'expo-haptics'
import { buzz, buzzForRisk } from './haptics'

jest.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  notificationAsync: jest.fn(async () => {}),
}))

describe('haptics', () => {
  it('maps the risk light to a matching vibration', () => {
    expect(buzzForRisk('green')).toBe('success')
    expect(buzzForRisk('yellow')).toBe('warning')
    expect(buzzForRisk('red')).toBe('danger')
  })

  it('asks the phone for the right pattern', () => {
    buzz('danger')
    expect(Haptics.notificationAsync).toHaveBeenLastCalledWith('error')
  })

  it('never throws when the phone cannot vibrate', async () => {
    ;(Haptics.notificationAsync as jest.Mock).mockRejectedValueOnce(new Error('no vibrator'))
    expect(() => buzz('success')).not.toThrow()
    await Promise.resolve()
  })
})
