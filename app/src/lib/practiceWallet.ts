import AsyncStorage from '@react-native-async-storage/async-storage'

/**
 * The practice wallet: lives inside Salvio, holds pretend SOL and USDC, and signs after an approval sheet
 * that looks like a real wallet's. Beginners practice sending and swapping with nothing to set up.
 * Turning on "my own wallet on Devnet" in Settings swaps it for real devnet transactions.
 */
export type PracticeWallet = { address: string; sol: number; usdc: number }
export type PracticeMode = 'sim' | 'devnet'

export const PRACTICE_FAUCET_SOL = 0.05
export const PRACTICE_FEE_SOL = 0.000005

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
type Rand = () => number

function base58(bytes: number[]): string {
  const digits = [0]
  for (const b of bytes) {
    let carry = b
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8
      digits[i] = carry % 58
      carry = (carry / 58) | 0
    }
    while (carry > 0) {
      digits.push(carry % 58)
      carry = (carry / 58) | 0
    }
  }
  let out = ''
  for (let k = 0; k < bytes.length && bytes[k] === 0; k++) out += '1'
  for (let i = digits.length - 1; i >= 0; i--) out += ALPHABET[digits[i]]
  return out
}

const randomBytes = (n: number, rand: Rand) => Array.from({ length: n }, () => Math.floor(rand() * 256))

/** Looks like a real address/signature, but no one holds a key for it. */
const fakeAddress = (rand: Rand) => base58(randomBytes(32, rand))
const fakeSignature = (rand: Rand) => base58(randomBytes(64, rand))

export function createPracticeWallet(rand: Rand = Math.random): PracticeWallet {
  return { address: fakeAddress(rand), sol: 0, usdc: 0 }
}

export function practiceFaucet(w: PracticeWallet, rand: Rand = Math.random) {
  return { wallet: { ...w, sol: w.sol + PRACTICE_FAUCET_SOL }, signature: fakeSignature(rand) }
}

/** Practice money never runs out: if the lesson needs more than the wallet has, the faucet tops it up first. */
function withFunds(w: PracticeWallet, solNeeded: number) {
  const toppedUp = w.sol < solNeeded + PRACTICE_FEE_SOL
  return { wallet: toppedUp ? { ...w, sol: w.sol + PRACTICE_FAUCET_SOL } : w, toppedUp }
}

export function practiceSend(w: PracticeWallet, amountSol: number, rand: Rand = Math.random) {
  const { wallet, toppedUp } = withFunds(w, amountSol)
  return {
    wallet: { ...wallet, sol: wallet.sol - amountSol - PRACTICE_FEE_SOL },
    signature: fakeSignature(rand),
    toppedUp,
  }
}

export function practiceSwap(w: PracticeWallet, amountSol: number, outUsdc: number, rand: Rand = Math.random) {
  const { wallet, toppedUp } = withFunds(w, amountSol)
  return {
    wallet: { ...wallet, sol: wallet.sol - amountSol - PRACTICE_FEE_SOL, usdc: wallet.usdc + outUsdc },
    signature: fakeSignature(rand),
    toppedUp,
  }
}

const WALLET_KEY = 'practice:wallet:v1'
const MODE_KEY = 'practice:mode:v1'

export async function loadPracticeWallet(): Promise<PracticeWallet | null> {
  try {
    const w = JSON.parse((await AsyncStorage.getItem(WALLET_KEY)) ?? 'null')
    return w && typeof w.address === 'string' && typeof w.sol === 'number' && typeof w.usdc === 'number' ? w : null
  } catch {
    return null
  }
}

export async function savePracticeWallet(w: PracticeWallet): Promise<void> {
  await AsyncStorage.setItem(WALLET_KEY, JSON.stringify(w))
}

export async function loadPracticeMode(): Promise<PracticeMode> {
  return (await AsyncStorage.getItem(MODE_KEY)) === 'devnet' ? 'devnet' : 'sim'
}

export async function savePracticeMode(m: PracticeMode): Promise<void> {
  await AsyncStorage.setItem(MODE_KEY, m)
}

/**
 * Picking a practice mode in Settings. Devnet only takes effect once the person says the wallet is on the
 * test network (otherwise Phantom blocks the practice transaction as "malicious"); going back to the practice
 * wallet is immediate, with a reminder to turn test mode off so real-money screens can connect again.
 */
export function practiceSwitch(
  current: PracticeMode,
  picked: PracticeMode,
): { apply: boolean; guide: 'on' | 'off' | null } {
  if (current === picked) return { apply: false, guide: null }
  return picked === 'devnet' ? { apply: false, guide: 'on' } : { apply: true, guide: 'off' }
}
