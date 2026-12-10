import AsyncStorage from '@react-native-async-storage/async-storage'
import { isValidSolanaAddress } from './address'
import {
  createPracticeWallet,
  loadPracticeMode,
  practiceSwitch,
  loadPracticeWallet,
  PRACTICE_FAUCET_SOL,
  PRACTICE_FEE_SOL,
  practiceFaucet,
  practiceSend,
  practiceSwap,
  savePracticeMode,
  savePracticeWallet,
} from './practiceWallet'

const rand = () => 0.5

describe('practice wallet', () => {
  it('starts empty, with an address that looks like a real one', () => {
    const w = createPracticeWallet(rand)
    expect(w.sol).toBe(0)
    expect(w.usdc).toBe(0)
    expect(isValidSolanaAddress(w.address)).toBe(true)
  })

  it('the faucet adds practice SOL', () => {
    const { wallet } = practiceFaucet(createPracticeWallet(rand))
    expect(wallet.sol).toBe(PRACTICE_FAUCET_SOL)
  })

  it('sending takes the amount plus the network fee', () => {
    const w = { ...createPracticeWallet(rand), sol: 0.05 }
    const { wallet, signature } = practiceSend(w, 0.01, rand)
    expect(wallet.sol).toBeCloseTo(0.05 - 0.01 - PRACTICE_FEE_SOL, 9)
    expect(signature.length).toBeGreaterThan(40)
  })

  it('never blocks a beginner: without enough practice SOL it tops up first', () => {
    const { wallet, toppedUp } = practiceSend(createPracticeWallet(rand), 0.01, rand)
    expect(toppedUp).toBe(true)
    expect(wallet.sol).toBeCloseTo(PRACTICE_FAUCET_SOL - 0.01 - PRACTICE_FEE_SOL, 9)
  })

  it('a swap turns SOL into USDC', () => {
    const w = { ...createPracticeWallet(rand), sol: 0.05 }
    const { wallet } = practiceSwap(w, 0.01, 1.42, rand)
    expect(wallet.sol).toBeCloseTo(0.05 - 0.01 - PRACTICE_FEE_SOL, 9)
    expect(wallet.usdc).toBeCloseTo(1.42, 9)
  })
})

describe('practice storage', () => {
  beforeEach(() => AsyncStorage.clear())

  it('keeps the practice wallet between launches', async () => {
    expect(await loadPracticeWallet()).toBeNull()
    const w = { ...createPracticeWallet(rand), sol: 0.04 }
    await savePracticeWallet(w)
    expect(await loadPracticeWallet()).toEqual(w)
  })

  it('practice is simulated unless the person turned on their own devnet wallet', async () => {
    expect(await loadPracticeMode()).toBe('sim')
    await savePracticeMode('devnet')
    expect(await loadPracticeMode()).toBe('devnet')
    await AsyncStorage.setItem('practice:mode:v1', 'junk')
    expect(await loadPracticeMode()).toBe('sim')
  })
})

describe('practiceSwitch', () => {
  it('waits for the person to turn on test mode in the wallet before using Devnet', () => {
    expect(practiceSwitch('sim', 'devnet')).toEqual({ apply: false, guide: 'on' })
  })
  it('goes back to the practice wallet at once and reminds to turn test mode off', () => {
    expect(practiceSwitch('devnet', 'sim')).toEqual({ apply: true, guide: 'off' })
  })
  it('does nothing when the mode is already picked', () => {
    expect(practiceSwitch('sim', 'sim')).toEqual({ apply: false, guide: null })
    expect(practiceSwitch('devnet', 'devnet')).toEqual({ apply: false, guide: null })
  })
})
