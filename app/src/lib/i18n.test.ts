import en from '../i18n/en.json';
import pt from '../i18n/pt.json';
import { setLocale, t } from './i18n';

describe('i18n', () => {
  afterEach(() => setLocale('en'));

  it('en and pt have the same keys', () => {
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort());
  });

  it('every literal t() key used in the app exists in en and pt', () => {
    const fs = require('fs') as typeof import('fs');
    const path = require('path') as typeof import('path');
    const used = new Set<string>();
    const walk = (dir: string) => {
      for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(f) && !/\.test\./.test(f)) {
          for (const m of fs.readFileSync(p, 'utf8').matchAll(/\bt\(\s*'([^'${}]+)'/g)) used.add(m[1]);
        }
      }
    };
    walk(path.join(__dirname, '..'));
    walk(path.join(__dirname, '..', '..', 'app'));
    const missing = [...used].filter((k) => !(k in en) || !(k in pt));
    expect(missing).toEqual([]);
  });

  it('translates and interpolates', () => {
    expect(t('common.retryIn', { min: 5 })).toBe('Try again in 5 min');
    setLocale('pt');
    expect(t('common.retryIn', { min: 5 })).toBe('Tente de novo em 5 min');
  });

  it('missing key returns the key itself', () => {
    expect(t('does.not.exist')).toBe('does.not.exist');
  });

  it('attribution text is exact', () => {
    expect(t('attribution.coingecko')).toBe('Data by CoinGecko API');
    setLocale('pt');
    expect(t('attribution.coingecko')).toBe('Data by CoinGecko API');
  });
});

describe('lesson explanations', () => {
  const actions = ['connect_wallet', 'receive_faucet', 'scan_token', 'send_sol', 'swap_sim_memo', 'stable_sim_memo'];
  const coins = ['SOL', 'BONK', 'JUP', 'WIF', 'USDC'];
  it.each([['en', en], ['pt', pt]] as const)('%s explains every lesson action and every time-machine coin', (_loc, dict) => {
    const d = dict as Record<string, string>;
    for (const a of actions) expect(d[`do.after.${a}`]).toBeTruthy();
    for (const c of coins) expect(d[`tm.coin.${c}`]).toBeTruthy();
    for (const a of actions.filter((x) => x !== 'scan_token')) expect(d[`do.after.practice.${a}`]).toBeTruthy();
  });
});
