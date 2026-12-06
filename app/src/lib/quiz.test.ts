import { gradeGuess, hypeLines, quizResult, type QuizToken } from './quiz';

const base: QuizToken = {
  address: 'x',
  symbol: 'HYPE',
  name: 'Hype',
  imageUrl: null,
  change24hPct: 312.5,
  volume24hUsd: 880_000,
  buys24h: 900,
  sells24h: 400,
  risk: {
    address: 'x',
    symbol: 'HYPE',
    name: 'Hype',
    mintAuthority: false,
    freezeAuthority: false,
    top10Pct: 20,
    liquidityUsd: 2_000_000,
    poolAgeDays: 300,
    gtScore: 80,
    isHoneypot: false,
  },
};

describe('gradeGuess', () => {
  it('is correct when the guess matches the risk light', () => {
    expect(gradeGuess(base, 'green')).toEqual({ correct: true, level: 'green', reasons: [] });
  });

  it('is wrong otherwise and still explains why', () => {
    const trap = { ...base, risk: { ...base.risk, liquidityUsd: 5_000 } };
    expect(gradeGuess(trap, 'green')).toEqual({ correct: false, level: 'red', reasons: ['very_low_liquidity'] });
  });
});

describe('hypeLines', () => {
  it('lists what a buyer sees first: the move, the volume and the buyers', () => {
    expect(hypeLines(base)).toEqual([
      { key: 'quiz.hype.change', vars: { change: '+312.5%' } },
      { key: 'quiz.hype.volume', vars: { volume: '$880,000.00' } },
      { key: 'quiz.hype.trades', vars: { buys: 900, sells: 400 } },
    ]);
  });

  it('skips numbers it does not have', () => {
    expect(hypeLines({ ...base, change24hPct: null, volume24hUsd: null, buys24h: null })).toEqual([]);
  });
});

describe('quizResult', () => {
  it('counts right answers and picks a message by score', () => {
    expect(quizResult([true, true, true, true, true, true])).toEqual({ right: 6, total: 6, messageKey: 'quiz.result.great' });
    expect(quizResult([true, true, true, false, false, false])).toEqual({ right: 3, total: 6, messageKey: 'quiz.result.ok' });
    expect(quizResult([false, false, true, false, false, false])).toEqual({ right: 1, total: 6, messageKey: 'quiz.result.learn' });
  });
});
