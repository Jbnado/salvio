import { judgeSwapSimulation, MAX_EXTRA_LAMPORTS, minReceived } from './swapGuard'

const IN = 100_000_000 // 0.1 SOL
const before = 1_000_000_000

describe('judgeSwapSimulation', () => {
  it('is ok when the wallet pays the input plus ordinary fees and rent', () => {
    expect(judgeSwapSimulation({ err: null, solBefore: before, solAfter: before - IN - 2_100_000 }, IN)).toBe('ok')
  })

  it('says the swap would fail when the dry run errors', () => {
    expect(
      judgeSwapSimulation({ err: { InstructionError: [3, 'Custom'] }, solBefore: before, solAfter: null }, IN),
    ).toBe('would_fail')
  })

  it('flags a transaction that takes more SOL than the quote showed', () => {
    const solAfter = before - IN - MAX_EXTRA_LAMPORTS - 1
    expect(judgeSwapSimulation({ err: null, solBefore: before, solAfter }, IN)).toBe('takes_too_much')
  })

  it('is exactly at the limit: still ok', () => {
    expect(judgeSwapSimulation({ err: null, solBefore: before, solAfter: before - IN - MAX_EXTRA_LAMPORTS }, IN)).toBe(
      'ok',
    )
  })

  it('is unknown, never a block, when the dry run did not return the wallet balance', () => {
    expect(judgeSwapSimulation({ err: null, solBefore: before, solAfter: null }, IN)).toBe('unknown')
    expect(judgeSwapSimulation(null, IN)).toBe('unknown')
  })
})

describe('minReceived', () => {
  it('is the quoted amount less the slippage the user accepted, rounded down', () => {
    expect(minReceived('1000000', 50)).toBe(995000)
    expect(minReceived('999', 100)).toBe(989)
    expect(minReceived('1000000', 0)).toBe(1000000)
  })

  it('is null when the quote amount is not a whole number', () => {
    expect(minReceived('abc', 50)).toBeNull()
    expect(minReceived('', 50)).toBeNull()
  })
})
