import { isValidSolanaAddress, parseScannedAddress } from './address';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

describe('isValidSolanaAddress', () => {
  it('accepts a real mint address', () => {
    expect(isValidSolanaAddress(BONK)).toBe(true);
  });
  it('rejects base58 that does not decode to 32 bytes', () => {
    expect(isValidSolanaAddress('1111111111111111111111111111111111')).toBe(false);
    expect(isValidSolanaAddress(BONK.slice(0, 31))).toBe(false);
  });
  it('rejects non-base58 characters', () => {
    expect(isValidSolanaAddress(BONK.replace('D', '0'))).toBe(false);
  });
});

describe('parseScannedAddress', () => {
  it('accepts a bare address (trimmed)', () => {
    expect(parseScannedAddress(`  ${BONK}\n`)).toEqual({ address: BONK });
  });
  it('parses solana: pay URI with amount', () => {
    expect(parseScannedAddress(`solana:${BONK}?amount=0.5`)).toEqual({ address: BONK, amount: 0.5 });
  });
  it('ignores an invalid amount', () => {
    expect(parseScannedAddress(`solana:${BONK}?amount=abc`)).toEqual({ address: BONK });
  });
  it('returns null for an https URL', () => {
    expect(parseScannedAddress(`https://evil.example/${BONK}`)).toBeNull();
  });
  it('returns null for random text', () => {
    expect(parseScannedAddress('hello world')).toBeNull();
  });
  it('returns null for base58 of wrong length', () => {
    expect(parseScannedAddress('abc123')).toBeNull();
  });
});
