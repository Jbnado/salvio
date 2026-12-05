export function formatUsd(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  if (n !== 0 && Math.abs(n) < 0.01) return '$' + Number(n.toPrecision(4)).toString();
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatPct(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  return (n >= 0 ? '+' : '') + n.toFixed(1) + '%';
}

export function formatSol(n: number): string {
  return `${Number(n.toFixed(6))} SOL`;
}

export function formatAmount(n: number): string {
  return Number(n.toPrecision(6)).toLocaleString('en-US', { maximumFractionDigits: 6 });
}

/** Keeps the first and last 4 chars: exactly what address poisoning imitates, so the full address is shown elsewhere. */
export const shortAddress = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
