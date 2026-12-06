import { scoreRisk } from './risk';
import type { TokenRiskInput } from './types';

const safe: TokenRiskInput = {
  address: 'x',
  symbol: 'SAFE',
  name: 'Safe',
  mintAuthority: false,
  freezeAuthority: false,
  top10Pct: 20,
  liquidityUsd: 2_000_000,
  poolAgeDays: 300,
  gtScore: 80,
  isHoneypot: false,
};

describe('scoreRisk', () => {
  it('green for a safe token', () => {
    expect(scoreRisk(safe)).toEqual({ level: 'green', reasons: [] });
  });

  it('red when mint authority is live on a thin market', () => {
    expect(scoreRisk({ ...safe, mintAuthority: true, liquidityUsd: 50_000 })).toEqual({
      level: 'red',
      reasons: ['mint_authority', 'low_liquidity'],
    });
  });

  it('only yellow when mint authority is live but the market is deep (stablecoins, LSTs)', () => {
    expect(scoreRisk({ ...safe, mintAuthority: true })).toEqual({ level: 'yellow', reasons: ['mint_authority'] });
  });

  it('ignores issuer authorities on well-known issued tokens (USDC, SKR)', () => {
    const usdc = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
    const skr = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3';
    for (const address of [usdc, skr]) {
      expect(scoreRisk({ ...safe, address, mintAuthority: true, freezeAuthority: true })).toEqual({ level: 'green', reasons: [] });
    }
  });

  it('red when honeypot', () => {
    expect(scoreRisk({ ...safe, isHoneypot: true })).toEqual({ level: 'red', reasons: ['honeypot'] });
  });

  it('red very_low_liquidity under 10k', () => {
    expect(scoreRisk({ ...safe, liquidityUsd: 9_999 })).toEqual({ level: 'red', reasons: ['very_low_liquidity'] });
  });

  it('red very_concentrated at top10 >= 80', () => {
    expect(scoreRisk({ ...safe, top10Pct: 80, liquidityUsd: 500_000 })).toEqual({ level: 'red', reasons: ['very_concentrated'] });
    expect(scoreRisk({ ...safe, top10Pct: 80, poolAgeDays: 100 })).toEqual({ level: 'red', reasons: ['very_concentrated'] });
  });

  it('only yellow for concentration on an established market (exchange and protocol vaults hold the top spots)', () => {
    expect(scoreRisk({ ...safe, top10Pct: 83, liquidityUsd: 1_000_000, poolAgeDays: 180 })).toEqual({ level: 'yellow', reasons: ['concentrated'] });
  });

  it('yellow for a 6-day-old pool', () => {
    expect(scoreRisk({ ...safe, poolAgeDays: 6 })).toEqual({ level: 'yellow', reasons: ['new_pool'] });
  });

  it('yellow for freeze authority, concentration 50, liquidity < 100k, gt < 50', () => {
    expect(scoreRisk({ ...safe, freezeAuthority: true })).toEqual({ level: 'yellow', reasons: ['freeze_authority'] });
    expect(scoreRisk({ ...safe, top10Pct: 50 })).toEqual({ level: 'yellow', reasons: ['concentrated'] });
    expect(scoreRisk({ ...safe, liquidityUsd: 99_999 })).toEqual({ level: 'yellow', reasons: ['low_liquidity'] });
    expect(scoreRisk({ ...safe, gtScore: 49 })).toEqual({ level: 'yellow', reasons: ['low_trust_score'] });
  });

  it('yellow not_enough_data for null input', () => {
    expect(scoreRisk(null)).toEqual({ level: 'yellow', reasons: ['not_enough_data'] });
  });

  it('yellow not_enough_data when 3+ risk fields are null', () => {
    expect(scoreRisk({ ...safe, top10Pct: null, liquidityUsd: null, gtScore: null })).toEqual({
      level: 'yellow',
      reasons: ['not_enough_data'],
    });
  });

  it('lists red reasons before yellow ones', () => {
    const r = scoreRisk({ ...safe, freezeAuthority: true, poolAgeDays: 1, mintAuthority: true, liquidityUsd: 5_000 });
    expect(r.level).toBe('red');
    expect(r.reasons).toEqual(['mint_authority', 'very_low_liquidity', 'freeze_authority', 'new_pool']);
  });
});
