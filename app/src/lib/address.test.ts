import { addressInText, isSkrName, isValidSolanaAddress, parseScannedAddress } from './address'

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'

describe('isValidSolanaAddress', () => {
  it('accepts a real mint address', () => {
    expect(isValidSolanaAddress(BONK)).toBe(true)
  })
  it('rejects base58 that does not decode to 32 bytes', () => {
    expect(isValidSolanaAddress('1111111111111111111111111111111111')).toBe(false)
    expect(isValidSolanaAddress(BONK.slice(0, 31))).toBe(false)
  })
  it('rejects non-base58 characters', () => {
    expect(isValidSolanaAddress(BONK.replace('D', '0'))).toBe(false)
  })
})

describe('parseScannedAddress', () => {
  it('accepts a bare address (trimmed)', () => {
    expect(parseScannedAddress(`  ${BONK}\n`)).toEqual({ address: BONK })
  })
  it('parses solana: pay URI with amount', () => {
    expect(parseScannedAddress(`solana:${BONK}?amount=0.5`)).toEqual({ address: BONK, amount: '0.5' })
  })
  it('keeps a tiny amount as typed (no 1e-7 that the amount field would reject)', () => {
    expect(parseScannedAddress(`solana:${BONK}?amount=0.0000001`)).toEqual({ address: BONK, amount: '0.0000001' })
  })
  it('drops the amount of a token payment (spl-token) so it is never pre-filled as SOL', () => {
    expect(
      parseScannedAddress(`solana:${BONK}?amount=10&spl-token=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`),
    ).toEqual({ address: BONK })
  })
  it('ignores an invalid amount', () => {
    expect(parseScannedAddress(`solana:${BONK}?amount=abc`)).toEqual({ address: BONK })
  })
  it('returns null for an https URL', () => {
    expect(parseScannedAddress(`https://evil.example/${BONK}`)).toBeNull()
  })
  it('returns null for random text', () => {
    expect(parseScannedAddress('hello world')).toBeNull()
  })
  it('returns null for base58 of wrong length', () => {
    expect(parseScannedAddress('abc123')).toBeNull()
  })
})

describe('isSkrName', () => {
  it('accepts a single .skr label in any case', () => {
    for (const ok of ['alice.skr', 'Alice.SKR', 'a-b_9.skr']) expect(isSkrName(ok)).toBe(true)
  })
  it('rejects addresses, other TLDs, subdomains and junk', () => {
    for (const bad of [
      'alice',
      'alice.sol',
      'a.b.skr',
      '.skr',
      'a b.skr',
      'So11111111111111111111111111111111111111112',
    ])
      expect(isSkrName(bad)).toBe(false)
  })
})

describe('addressInText', () => {
  it('finds an address on its own, inside a sentence, and inside a link', () => {
    expect(addressInText(BONK)).toBe(BONK)
    expect(addressInText(`compra esse aqui ${BONK} vai subir!!`)).toBe(BONK)
    expect(addressInText(`https://dexscreener.com/solana/${BONK}?ref=x`)).toBe(BONK)
  })
  it('skips base58-looking words that are not 32-byte addresses', () => {
    expect(addressInText('abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQR')).toBeNull()
    expect(addressInText('bonk')).toBeNull()
    expect(addressInText('')).toBeNull()
  })
})
