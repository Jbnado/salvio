import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from './api';
import { applyCurrency, CURRENCIES, defaultCurrency, loadCurrency, saveCurrency } from './currency';
import { formatUsd } from './format';

jest.mock('./api');
const mockedApi = api as jest.Mocked<typeof api>;
const RATES = { usd: { unit: '$', perUsd: 1 }, brl: { unit: 'R$', perUsd: 5.5 }, eur: { unit: '€', perUsd: 0.9 }, jpy: { unit: '¥', perUsd: 150 }, ars: { unit: '$', perUsd: 1000 } };

beforeEach(async () => {
  await AsyncStorage.clear();
  mockedApi.getFx.mockResolvedValue(RATES);
});
afterEach(async () => {
  mockedApi.getFx.mockReset();
  await applyCurrency('usd');
});

describe('currency', () => {
  it('defaults to reais in Portuguese and dollars in English', () => {
    expect(defaultCurrency('pt')).toBe('brl');
    expect(defaultCurrency('en')).toBe('usd');
  });

  it('offers a short list with the dollar first', () => {
    expect(CURRENCIES[0]).toBe('usd');
    expect(CURRENCIES).toEqual(expect.arrayContaining(['brl', 'eur', 'gbp', 'jpy']));
  });

  it('shows every USD amount in the chosen currency, with its own separators', async () => {
    expect(await applyCurrency('brl')).toBe('brl');
    expect(formatUsd(1000)).toBe('R$ 5.500,00');
    expect(formatUsd(0.00001)).toBe('R$ 0,000055');
    await applyCurrency('eur');
    expect(formatUsd(10)).toBe('€9.00');
    await applyCurrency('jpy');
    expect(formatUsd(10)).toBe('¥1,500');
    await applyCurrency('ars');
    expect(formatUsd(1)).toBe('AR$ 1.000,00'); // never a bare $ that reads as dollars
  });

  it('falls back to the last rates it saw when offline, and to dollars when it never saw any', async () => {
    await applyCurrency('brl');
    mockedApi.getFx.mockRejectedValue(new Error('offline'));
    expect(await applyCurrency('brl')).toBe('brl');
    expect(formatUsd(1)).toBe('R$ 5,50');
    await AsyncStorage.clear();
    expect(await applyCurrency('eur')).toBe('usd');
    expect(formatUsd(1)).toBe('$1.00');
  });

  it('remembers the choice', async () => {
    expect(await loadCurrency()).toBeNull();
    await saveCurrency('gbp');
    expect(await loadCurrency()).toBe('gbp');
  });
});
