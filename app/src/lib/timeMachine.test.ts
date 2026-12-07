import { inParts, lumpSum, timeMachineTakeaway, windowOf } from './timeMachine';

const DAY = 86_400_000;
// 11 daily prices: dips to 5 in the middle, ends at 20.
const prices: [number, number][] = [10, 9, 8, 6, 5, 7, 9, 12, 15, 18, 20].map((p, i) => [i * DAY, p]);

describe('windowOf', () => {
  it('keeps the last N days plus the starting day', () => {
    expect(windowOf(prices, 3).map(([, p]) => p)).toEqual([12, 15, 18, 20]);
  });
  it('uses everything when the history is shorter', () => {
    expect(windowOf(prices, 365)).toHaveLength(11);
  });
});

describe('lumpSum', () => {
  it('shows the final value and the worst and best moments along the way', () => {
    expect(lumpSum(prices, 365, 100)).toEqual({
      startMs: 0,
      finalUsd: 200,
      changePct: 100,
      worstUsd: 50,
      worstMs: 4 * DAY,
      bestUsd: 200,
    });
  });

  it('returns null without at least two prices', () => {
    expect(lumpSum([[0, 1]], 30, 100)).toBeNull();
  });
});

describe('inParts', () => {
  it('splits the money into equal buys spread over the window', () => {
    // evenly spaced indexes 0, 3, 7, 10 → buys $25 at prices 10, 6, 12, 20
    const r = inParts(prices, 365, 100, 4)!;
    expect(r.investedUsd).toBe(100);
    expect(r.finalUsd).toBeCloseTo(25 * (20 / 10 + 20 / 6 + 20 / 12 + 20 / 20), 6);
  });
});

describe('timeMachineTakeaway', () => {
  const base = { startMs: 0, changePct: 0, worstMs: 0, bestUsd: 100 };
  it('says how deep the worst moment went', () => {
    const r = timeMachineTakeaway({ ...base, finalUsd: 150, worstUsd: 40 }, { investedUsd: 100, finalUsd: 120 }, 100);
    expect(r.dip).toEqual({ key: 'tm.take.dip', vars: { pct: '60%' } });
  });
  it('skips the dip line when it never went below the start', () => {
    expect(timeMachineTakeaway({ ...base, finalUsd: 150, worstUsd: 100 }, null, 100).dip).toBeNull();
  });
  it('compares buying at once with buying in parts', () => {
    expect(timeMachineTakeaway({ ...base, finalUsd: 150, worstUsd: 90 }, { investedUsd: 100, finalUsd: 120 }, 100).parts?.key).toBe('tm.take.lumpWon');
    expect(timeMachineTakeaway({ ...base, finalUsd: 80, worstUsd: 60 }, { investedUsd: 100, finalUsd: 95 }, 100).parts?.key).toBe('tm.take.partsWon');
    expect(timeMachineTakeaway({ ...base, finalUsd: 100.4, worstUsd: 99.8 }, { investedUsd: 100, finalUsd: 100.2 }, 100).parts?.key).toBe('tm.take.same');
  });
});
