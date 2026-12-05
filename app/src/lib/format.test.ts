import { formatPct, formatSol, formatUsd, shortAddress } from './format';

describe('format', () => {
  it('formats usd for big and tiny prices', () => {
    expect(formatUsd(1234.5)).toBe('$1,234.50');
    expect(formatUsd(0.5)).toBe('$0.50');
    expect(formatUsd(0.00002134)).toBe('$0.00002134');
    expect(formatUsd(null)).toBe('—');
  });
  it('formats signed percent', () => {
    expect(formatPct(3.456)).toBe('+3.5%');
    expect(formatPct(-12)).toBe('-12.0%');
    expect(formatPct(null)).toBe('—');
  });
  it('formats SOL without trailing noise', () => {
    expect(formatSol(1.5)).toBe('1.5 SOL');
    expect(formatSol(0.0123456789)).toBe('0.012346 SOL');
  });
  it('shortens addresses keeping 4+4', () => {
    expect(shortAddress('GNP8LCKqJevCZMXaGYMqEC9FfzaNUgtToJv2yu9Vqsnp')).toBe('GNP8…qsnp');
  });
});
