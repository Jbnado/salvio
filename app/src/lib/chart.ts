import type { ChartPoint } from './api';

const r = (n: number) => Math.round(n * 100) / 100;

/** SVG paths for a price line (oldest on the left, highest price at the top) and the area under it. */
export function chartShape(points: ChartPoint[], width: number, height: number) {
  if (points.length < 2) return null;
  const prices = points.map((p) => p.usd);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min;
  const xy = points.map((p, i) => [r((i / (points.length - 1)) * width), r(span === 0 ? height / 2 : height - ((p.usd - min) / span) * height)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const first = prices[0];
  const last = prices[prices.length - 1];
  return {
    line,
    area: `${line} L${width},${height} L0,${height} Z`,
    min,
    max,
    first,
    last,
    changePct: first === 0 ? 0 : ((last - first) / first) * 100,
    up: last >= first,
  };
}
