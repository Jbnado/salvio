import { burnable, checkupActions, chunk, parseTokenAccount, planCheckup, type TokenAccountInfo } from './checkup'

const OWNER = 'Owner1111111111111111111111111111111111111'
const SPL = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const T22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'

const acc = (over: Partial<TokenAccountInfo>): TokenAccountInfo => ({
  pubkey: 'Acc',
  program: SPL,
  mint: 'Mint',
  rawAmount: '0',
  uiAmount: 0,
  decimals: 6,
  lamports: 2_039_280,
  delegate: null,
  delegatedAmount: '0',
  frozen: false,
  isNative: false,
  closeAuthority: null,
  withheldFees: false,
  blockedByExtension: false,
  ...over,
})

describe('parseTokenAccount', () => {
  it('reads what the check-up needs from a jsonParsed token account', () => {
    const keyed = {
      pubkey: 'Acc1',
      account: {
        lamports: 2_074_080,
        owner: T22,
        data: {
          parsed: {
            info: {
              mint: 'MintA',
              owner: OWNER,
              state: 'initialized',
              isNative: false,
              tokenAmount: { amount: '0', decimals: 9, uiAmount: 0 },
              delegate: 'Drainer',
              delegatedAmount: { amount: '5000' },
              closeAuthority: OWNER,
              extensions: [{ extension: 'transferFeeAmount', state: { withheldAmount: 12 } }],
            },
          },
        },
      },
    }
    expect(parseTokenAccount(keyed)).toEqual({
      pubkey: 'Acc1',
      program: T22,
      mint: 'MintA',
      rawAmount: '0',
      uiAmount: 0,
      decimals: 9,
      lamports: 2_074_080,
      delegate: 'Drainer',
      delegatedAmount: '5000',
      frozen: false,
      isNative: false,
      closeAuthority: OWNER,
      withheldFees: true,
      blockedByExtension: false,
    })
  })

  it('defaults the optional fields', () => {
    const keyed = {
      pubkey: 'Acc2',
      account: {
        lamports: 1,
        owner: SPL,
        data: {
          parsed: { info: { mint: 'M', state: 'frozen', tokenAmount: { amount: '7', decimals: 0, uiAmount: 7 } } },
        },
      },
    }
    expect(parseTokenAccount(keyed)).toMatchObject({
      delegate: null,
      delegatedAmount: '0',
      frozen: true,
      isNative: false,
      closeAuthority: null,
      withheldFees: false,
      blockedByExtension: false,
    })
  })

  it('marks Token-2022 confidential transfer accounts as not closable', () => {
    const keyed = {
      pubkey: 'Acc3',
      account: {
        lamports: 1,
        owner: T22,
        data: {
          parsed: {
            info: {
              mint: 'M',
              state: 'initialized',
              tokenAmount: { amount: '0', decimals: 0, uiAmount: 0 },
              extensions: [{ extension: 'confidentialTransferAccount', state: {} }],
            },
          },
        },
      },
    }
    expect(parseTokenAccount(keyed).blockedByExtension).toBe(true)
  })
})

describe('planCheckup', () => {
  it('finds empty accounts to close and adds up the rent they hold', () => {
    const plan = planCheckup([acc({ pubkey: 'E1' }), acc({ pubkey: 'E2', lamports: 2_000_000 })], OWNER, new Set())
    expect(plan.empty.map((i) => i.account.pubkey)).toEqual(['E1', 'E2'])
    expect(plan.recoverLamports).toBe(4_039_280)
  })

  it('skips accounts that cannot be closed: frozen, fees withheld, or someone else is the close authority', () => {
    const plan = planCheckup(
      [
        acc({ pubkey: 'F', frozen: true }),
        acc({ pubkey: 'W', withheldFees: true }),
        acc({ pubkey: 'C', closeAuthority: 'Someone' }),
        acc({ pubkey: 'X', blockedByExtension: true }),
      ],
      OWNER,
      new Set(),
    )
    expect(plan.empty).toEqual([])
    expect(plan.recoverLamports).toBe(0)
  })

  it('flags live delegations (permissions to move your tokens) for revoking, even on accounts with a balance', () => {
    const plan = planCheckup(
      [
        acc({ pubkey: 'D', rawAmount: '100', uiAmount: 0.0001, delegate: 'Drainer', delegatedAmount: '100' }),
        acc({ pubkey: 'Z', delegate: 'Old', delegatedAmount: '0' }),
      ],
      OWNER,
      new Set(),
    )
    expect(plan.delegations.map((i) => [i.account.pubkey, i.account.delegate])).toEqual([['D', 'Drainer']])
  })

  it('offers burning spam tokens and closing their accounts, and counts that rent', () => {
    const spam = acc({ pubkey: 'S', mint: 'SpamMint', rawAmount: '1000', uiAmount: 1000, lamports: 2_039_280 })
    const kept = acc({ pubkey: 'K', mint: 'GoodMint', rawAmount: '5', uiAmount: 5 })
    const plan = planCheckup([spam, kept], OWNER, new Set(['SpamMint']))
    expect(plan.junk.map((i) => i.account.pubkey)).toEqual(['S'])
    expect(plan.recoverLamports).toBe(2_039_280)
  })

  it('unwraps wrapped SOL: closing returns the balance and the rent', () => {
    const wsol = acc({ pubkey: 'N', isNative: true, rawAmount: '50000000', uiAmount: 0.05, lamports: 52_039_280 })
    const plan = planCheckup([wsol], OWNER, new Set())
    expect(plan.wrapped.map((i) => i.account.pubkey)).toEqual(['N'])
    expect(plan.recoverLamports).toBe(52_039_280)
  })

  it('is clean when there is nothing to fix', () => {
    const plan = planCheckup([acc({ rawAmount: '5', uiAmount: 5 })], OWNER, new Set())
    expect(plan).toEqual({ empty: [], delegations: [], junk: [], wrapped: [], recoverLamports: 0, issues: 0 })
  })

  it('counts the issues', () => {
    const plan = planCheckup(
      [acc({ pubkey: 'E' }), acc({ pubkey: 'D', rawAmount: '1', uiAmount: 1, delegate: 'X', delegatedAmount: '1' })],
      OWNER,
      new Set(),
    )
    expect(plan.issues).toBe(2)
  })
})

describe('chunk', () => {
  it('splits a list into groups that fit in one transaction', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(chunk([], 3)).toEqual([])
  })
})

describe('burnable', () => {
  it('only offers burning with a real spam signal, never for a missing price alone', () => {
    expect(burnable(['no_market_price'])).toBe(false)
    expect(burnable(['no_market_price', 'url_in_name'])).toBe(true)
    expect(burnable(['red_risk'])).toBe(true)
  })
})

describe('checkupActions', () => {
  it('turns the chosen fixes into actions and drops a revoke when that account is being closed anyway', () => {
    const junk = acc({
      pubkey: 'J',
      mint: 'SpamMint',
      rawAmount: '1000',
      uiAmount: 1000,
      delegate: 'D',
      delegatedAmount: '5',
    })
    const kept = acc({ pubkey: 'K', rawAmount: '5', uiAmount: 5, delegate: 'D', delegatedAmount: '5' })
    const actions = checkupActions([
      { section: 'empty', account: acc({ pubkey: 'E' }) },
      { section: 'junk', account: junk },
      { section: 'delegations', account: junk },
      { section: 'delegations', account: kept },
    ])
    expect(actions).toEqual([
      { kind: 'revoke', account: 'K', program: SPL },
      { kind: 'close', account: 'E', program: SPL },
      { kind: 'burn_close', account: 'J', mint: 'SpamMint', amount: 1000n, decimals: 6, program: SPL },
    ])
  })
})
