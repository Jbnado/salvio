import { classifyTxError, connectErrorKey, txErrorKey } from './txErrors'

class FakeMwaError extends Error {
  constructor(
    public code: string | number,
    message: string,
  ) {
    super(message)
  }
}

describe('classifyTxError', () => {
  it('MWA ERROR_NOT_SIGNED (-3) → user_rejected', () => {
    expect(classifyTxError(new FakeMwaError(-3, 'declined'))).toBe('user_rejected')
  })
  it('MWA authorization failed (-1) → user_rejected', () => {
    expect(classifyTxError(new FakeMwaError(-1, 'auth failed'))).toBe('user_rejected')
  })
  it('session closed by wallet (Seeker Wallet decline bug) → user_rejected', () => {
    expect(
      classifyTxError(
        new FakeMwaError('ERROR_SESSION_CLOSED', 'The wallet session closed before a response was received'),
      ),
    ).toBe('user_rejected')
  })
  it('plain "User rejected the request" message → user_rejected', () => {
    expect(classifyTxError(new Error('User rejected the request.'))).toBe('user_rejected')
  })
  it('ERROR_WALLET_NOT_FOUND → no_wallet', () => {
    expect(classifyTxError(new FakeMwaError('ERROR_WALLET_NOT_FOUND', 'Found no installed wallet'))).toBe('no_wallet')
  })
  it('insufficient lamports / custom 0x1 → insufficient_funds', () => {
    expect(classifyTxError(new Error('Transfer: insufficient lamports 100, need 5000'))).toBe('insufficient_funds')
    expect(classifyTxError(new Error('custom program error: 0x1'))).toBe('insufficient_funds')
    expect(classifyTxError(new Error('Attempt to debit an account but found no record of a prior credit.'))).toBe(
      'insufficient_funds',
    )
  })
  it('blockhash not found → wrong_network', () => {
    expect(classifyTxError(new Error('Transaction simulation failed: Blockhash not found'))).toBe('wrong_network')
  })
  it('Network request failed → network', () => {
    expect(classifyTxError(new TypeError('Network request failed'))).toBe('network')
  })
  it('anything else → unknown', () => {
    expect(classifyTxError(new Error('boom'))).toBe('unknown')
    expect(classifyTxError('weird')).toBe('unknown')
  })
})

describe('txErrorKey', () => {
  it('uses lesson copy on devnet', () => {
    expect(txErrorKey('insufficient_funds', 'devnet')).toBe('tx.error.insufficient_funds')
  })
  it('never tells a real-money user to get practice SOL or switch to Devnet', () => {
    expect(txErrorKey('insufficient_funds', 'mainnet')).toBe('tx.error.real.insufficient_funds')
    expect(txErrorKey('wrong_network', 'mainnet')).toBe('tx.error.real.wrong_network')
    expect(txErrorKey('user_rejected', 'mainnet')).toBe('tx.error.user_rejected')
  })
})

describe('connectErrorKey', () => {
  it('a declined connection may be a cancel or a wallet in test mode, the wallet sends the same error for both', () => {
    expect(connectErrorKey('user_rejected')).toBe('connect.error.declined')
  })
  it('everything else reads like any real-money error', () => {
    expect(connectErrorKey('no_wallet')).toBe('tx.error.no_wallet')
    expect(connectErrorKey('wrong_network')).toBe('tx.error.real.wrong_network')
  })
})
