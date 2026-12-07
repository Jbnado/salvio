import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from '../../lib/api';
import { loadPracticeWallet, PRACTICE_FAUCET_SOL, savePracticeWallet } from '../../lib/practiceWallet';
import { practiceApproval, runPracticeAction } from './practiceActions';

jest.mock('../../lib/api');
const mockedApi = api as jest.Mocked<typeof api>;

beforeEach(async () => {
  await AsyncStorage.clear();
  mockedApi.getTokens.mockResolvedValue([{ priceUsd: 150 } as never]);
});
afterEach(() => mockedApi.getTokens.mockReset());

describe('practiceApproval', () => {
  it('asks before connecting, sending and swapping, like a real wallet', async () => {
    expect(await practiceApproval('connect_wallet')).toEqual({ kind: 'connect' });
    expect(await practiceApproval('send_sol')).toMatchObject({ kind: 'send', amountSol: 0.01, to: null });
    expect((await practiceApproval('swap_sim_memo'))?.kind).toBe('swap');
    expect((await practiceApproval('stable_sim_memo'))?.kind).toBe('stable');
  });

  it('receiving and scanning need no signature', async () => {
    expect(await practiceApproval('receive_faucet')).toBeNull();
    expect(await practiceApproval('scan_token')).toBeNull();
  });

  it('a swap quote uses the live SOL price', async () => {
    const a = await practiceApproval('swap_sim_memo');
    expect(a).toMatchObject({ kind: 'swap', amountSol: 0.01 });
    expect(a && 'outUsdc' in a && a.outUsdc).toBeCloseTo(1.5, 6);
  });
});

describe('runPracticeAction', () => {
  it('connect creates the practice wallet once and keeps it', async () => {
    await runPracticeAction('connect_wallet', { kind: 'connect' });
    const first = await loadPracticeWallet();
    await runPracticeAction('connect_wallet', { kind: 'connect' });
    expect(first).not.toBeNull();
    expect(await loadPracticeWallet()).toEqual(first);
  });

  it('the faucet fills the practice wallet', async () => {
    const r = await runPracticeAction('receive_faucet', null);
    expect(r.practice).toBe(true);
    expect((await loadPracticeWallet())?.sol).toBe(PRACTICE_FAUCET_SOL);
  });

  it('sending works even if the person skipped the faucet', async () => {
    const r = await runPracticeAction('send_sol', { kind: 'send', amountSol: 0.01, to: null, feeSol: 0.000005 });
    expect(r).toMatchObject({ practice: true });
    expect((await loadPracticeWallet())!.sol).toBeCloseTo(PRACTICE_FAUCET_SOL - 0.01 - 0.000005, 9);
  });

  it('a swap reports what was simulated and adds the USDC', async () => {
    await savePracticeWallet({ address: 'x', sol: 0.05, usdc: 0 });
    const r = await runPracticeAction('swap_sim_memo', { kind: 'swap', amountSol: 0.01, outUsdc: 1.49, feeSol: 0.000005 });
    expect(r.simulated).toEqual({ amountSol: 0.01, outUsdc: 1.49 });
    expect((await loadPracticeWallet())!.usdc).toBeCloseTo(1.49, 9);
  });
});
