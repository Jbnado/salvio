import en from '../i18n/en.json';
import pt from '../i18n/pt.json';
import { setLocale, t } from './i18n';

describe('i18n', () => {
  afterEach(() => setLocale('en'));

  it('en and pt have the same keys', () => {
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort());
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
