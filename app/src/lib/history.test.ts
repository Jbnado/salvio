import { counterparties, incomingSolTransfers, type ParsedTxLike } from './history';

const ME = 'GNP8LCKqJevCZMXaGYMqEC9FfzaNUgtToJv2yu9Vqsnp';
const A = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const B = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const C = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN';

const solTransfer = (source: string, destination: string, lamports: number): ParsedTxLike => ({
  transaction: { message: { instructions: [{ program: 'system', parsed: { type: 'transfer', info: { source, destination, lamports } } }] } },
});
const splTransfer = (authority: string, destinationOwner?: string): ParsedTxLike => ({
  transaction: {
    message: {
      instructions: [
        { program: 'spl-token', parsed: { type: 'transferChecked', info: { authority, destination: 'ataX', destinationOwner } } },
      ],
    },
  },
});

describe('counterparties', () => {
  it('collects addresses I sent SOL to, most recent first, unique', () => {
    expect(counterparties([solTransfer(ME, A, 5), solTransfer(ME, B, 5), solTransfer(ME, A, 1)], ME)).toEqual([A, B]);
  });
  it('ignores transfers I received', () => {
    expect(counterparties([solTransfer(C, ME, 5)], ME)).toEqual([]);
  });
  it('includes SPL destination owners when known', () => {
    expect(counterparties([splTransfer(ME, C), splTransfer(ME)], ME)).toEqual([C]);
  });
  it('resolves the SPL destination owner from postTokenBalances (jsonParsed has no destinationOwner)', () => {
    const tx: ParsedTxLike = {
      transaction: {
        message: {
          accountKeys: [{ pubkey: ME }, { pubkey: 'ataX' }],
          instructions: [{ program: 'spl-token', parsed: { type: 'transferChecked', info: { authority: ME, destination: 'ataX' } } }],
        },
      },
      meta: { postTokenBalances: [{ accountIndex: 1, owner: C }] },
    };
    expect(counterparties([tx], ME)).toEqual([C]);
  });
  it('survives null / unparsed transactions', () => {
    expect(counterparties([null, { transaction: { message: { instructions: [{ programId: 'x' }] } } }], ME)).toEqual([]);
  });
});

describe('incomingSolTransfers', () => {
  it('returns SOL sent to me with sender and amount', () => {
    expect(incomingSolTransfers([solTransfer(C, ME, 1), solTransfer(ME, A, 9)], ME)).toEqual([{ from: C, lamports: 1 }]);
  });
});
