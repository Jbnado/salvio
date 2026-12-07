import { resolveSwapOutput, riskGate } from './gates';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

describe('resolveSwapOutput with SOL', () => {
  it('rejects SOL as the output: the input is already SOL', () => {
    expect(resolveSwapOutput('So11111111111111111111111111111111111111112', 'x')).toEqual({ mint: null, invalid: true });
  });
});

describe('resolveSwapOutput', () => {
  it('uses the chip when nothing is pasted', () => {
    expect(resolveSwapOutput('  ', USDC)).toEqual({ mint: USDC, invalid: false });
  });
  it('uses a valid pasted mint', () => {
    expect(resolveSwapOutput(` ${BONK} `, USDC)).toEqual({ mint: BONK, invalid: false });
  });
  it('never falls back to the chip when the pasted mint is invalid', () => {
    expect(resolveSwapOutput(BONK.slice(0, 20), USDC)).toEqual({ mint: null, invalid: true });
  });
});

describe('riskGate', () => {
  it('blocks confirming while the risk check is loading', () => {
    expect(riskGate('loading', null)).toEqual({ blocked: true, needsAck: false, unchecked: false });
  });
  it('asks for acknowledgement when the risk check failed', () => {
    expect(riskGate('error', null)).toEqual({ blocked: false, needsAck: true, unchecked: true });
  });
  it('asks for acknowledgement on red', () => {
    expect(riskGate('success', 'red')).toEqual({ blocked: false, needsAck: true, unchecked: false });
  });
  it('lets green, yellow and SOL (no check) through', () => {
    expect(riskGate('success', 'yellow')).toEqual({ blocked: false, needsAck: false, unchecked: false });
    expect(riskGate('none', null)).toEqual({ blocked: false, needsAck: false, unchecked: false });
  });
});
