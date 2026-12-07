import { resolveSwapOutput, riskGate, buyOffer, swapPreset } from './gates'

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

describe('resolveSwapOutput with SOL', () => {
  it('rejects SOL as the output: the input is already SOL', () => {
    expect(resolveSwapOutput('So11111111111111111111111111111111111111112', 'x')).toEqual({ mint: null, invalid: true })
  })
})

describe('resolveSwapOutput', () => {
  it('uses the chip when nothing is pasted', () => {
    expect(resolveSwapOutput('  ', USDC)).toEqual({ mint: USDC, invalid: false })
  })
  it('uses a valid pasted mint', () => {
    expect(resolveSwapOutput(` ${BONK} `, USDC)).toEqual({ mint: BONK, invalid: false })
  })
  it('never falls back to the chip when the pasted mint is invalid', () => {
    expect(resolveSwapOutput(BONK.slice(0, 20), USDC)).toEqual({ mint: null, invalid: true })
  })
})

describe('riskGate', () => {
  it('blocks confirming while the risk check is loading', () => {
    expect(riskGate('loading', null)).toEqual({ blocked: true, needsAck: false, unchecked: false })
  })
  it('asks for acknowledgement when the risk check failed', () => {
    expect(riskGate('error', null)).toEqual({ blocked: false, needsAck: true, unchecked: true })
  })
  it('asks for acknowledgement on red', () => {
    expect(riskGate('success', 'red')).toEqual({ blocked: false, needsAck: true, unchecked: false })
  })
  it('lets green, yellow and SOL (no check) through', () => {
    expect(riskGate('success', 'yellow')).toEqual({ blocked: false, needsAck: false, unchecked: false })
    expect(riskGate('none', null)).toEqual({ blocked: false, needsAck: false, unchecked: false })
  })
})

describe('buyOffer', () => {
  const MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
  it('offers a quick buy for a token that is not red', () => {
    expect(buyOffer(MINT, 'green')).toBe(true)
    expect(buyOffer(MINT, 'yellow')).toBe(true)
  })
  it('never offers one for a red token or for SOL itself', () => {
    expect(buyOffer(MINT, 'red')).toBe(false)
    expect(buyOffer('So11111111111111111111111111111111111111112', 'green')).toBe(false)
  })
})

describe('swapPreset', () => {
  const chips = ['USDC_MINT', 'BONK_MINT']
  it('a token that is one of the chips selects the chip', () => {
    expect(swapPreset('BONK_MINT', chips, 'USDC_MINT')).toEqual({ outMint: 'BONK_MINT', customMint: '' })
  })
  it('any other token goes into the pasted-address field', () => {
    expect(swapPreset('OTHER', chips, 'USDC_MINT')).toEqual({ outMint: 'USDC_MINT', customMint: 'OTHER' })
  })
  it('no token keeps the default', () => {
    expect(swapPreset(undefined, chips, 'USDC_MINT')).toEqual({ outMint: 'USDC_MINT', customMint: '' })
  })
})
