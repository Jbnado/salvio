const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

/** Decoded byte length of a base58 string (no web3.js: keeps this module pure for jest and the widget task). */
function base58ByteLength(s: string): number {
  const bytes: number[] = []
  for (const ch of s) {
    let carry = ALPHABET.indexOf(ch)
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58
      bytes[i] = carry & 0xff
      carry >>= 8
    }
    while (carry > 0) {
      bytes.push(carry & 0xff)
      carry >>= 8
    }
  }
  let leadingZeros = 0
  while (s[leadingZeros] === '1') leadingZeros++
  return bytes.length + leadingZeros
}

export function isValidSolanaAddress(s: string): boolean {
  return BASE58.test(s) && base58ByteLength(s) === 32
}

/** The first real Solana address inside free text: a message, a link, a tweet. null when there is none. */
export function addressInText(text: string): string | null {
  for (const m of text.matchAll(/[1-9A-HJ-NP-Za-km-z]{32,44}/g)) if (isValidSolanaAddress(m[0])) return m[0]
  return null
}

/** A single `.skr` label such as "alice.skr" (Seeker names). The server resolves it to the wallet that owns it. */
export function isSkrName(s: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{0,62}\.skr$/i.test(s.trim())
}

/** amount stays a string exactly as encoded, so it can go straight into the amount field (Number would print 1e-7). */
export function parseScannedAddress(raw: string): { address: string; amount?: string } | null {
  const s = raw.trim()
  if (isValidSolanaAddress(s)) return { address: s }
  const m = /^solana:([^?]+)(?:\?(.*))?$/i.exec(s)
  if (!m || !isValidSolanaAddress(m[1])) return null
  const params = new URLSearchParams(m[2] ?? '')
  // A Solana Pay token request: the amount is in that token, not SOL. Keep only the address.
  if (params.has('spl-token')) return { address: m[1] }
  const amountStr = params.get('amount')
  const valid = amountStr !== null && /^\d+(\.\d+)?$/.test(amountStr) && Number(amountStr) > 0
  return valid ? { address: m[1], amount: amountStr } : { address: m[1] }
}
