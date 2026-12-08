import { formatCount, formatPct, formatUsd } from './format'
import { scoreRisk, type RiskLevel, type RiskReason } from './risk'
import type { TokenRiskInput } from './types'

/** A token in the live "Trap or not?" round: what a buyer sees (hype) and what the risk light sees. */
export type QuizToken = {
  address: string
  symbol: string
  name: string
  imageUrl: string | null
  change24hPct: number | null
  volume24hUsd: number | null
  buys24h: number | null
  sells24h: number | null
  risk: TokenRiskInput
}

export type Line = { key: string; vars: Record<string, string | number> }

export function gradeGuess(
  token: QuizToken,
  guess: RiskLevel,
): { correct: boolean; level: RiskLevel; reasons: RiskReason[] } {
  const { level, reasons } = scoreRisk(token.risk)
  return { correct: guess === level, level, reasons }
}

/** The numbers that make a token look exciting, shown before the answer. */
export function hypeLines(token: QuizToken): Line[] {
  const lines: Line[] = []
  if (token.change24hPct !== null)
    lines.push({ key: 'quiz.hype.change', vars: { change: formatPct(token.change24hPct) } })
  if (token.volume24hUsd !== null)
    lines.push({ key: 'quiz.hype.volume', vars: { volume: formatUsd(token.volume24hUsd) } })
  if (token.buys24h !== null && token.sells24h !== null)
    lines.push({
      key: 'quiz.hype.trades',
      vars: { buys: formatCount(token.buys24h), sells: formatCount(token.sells24h) },
    })
  return lines
}

/** The facts the risk light reads, shown as clues before the answer. Unknown facts are left out. */
export function clueLines(token: QuizToken): Line[] {
  const r = token.risk
  const lines: Line[] = []
  if (r.liquidityUsd !== null) lines.push({ key: 'quiz.clue.liquidity', vars: { usd: formatUsd(r.liquidityUsd) } })
  if (r.top10Pct !== null) lines.push({ key: 'quiz.clue.top10', vars: { pct: Math.round(r.top10Pct) } })
  if (r.poolAgeDays !== null) lines.push({ key: 'quiz.clue.age', vars: { days: Math.round(r.poolAgeDays) } })
  if (r.mintAuthority !== null)
    lines.push({ key: r.mintAuthority ? 'quiz.clue.mint.yes' : 'quiz.clue.mint.no', vars: {} })
  if (r.freezeAuthority !== null)
    lines.push({ key: r.freezeAuthority ? 'quiz.clue.freeze.yes' : 'quiz.clue.freeze.no', vars: {} })
  if (r.gtScore !== null) lines.push({ key: 'quiz.clue.score', vars: { score: Math.round(r.gtScore) } })
  if (r.isHoneypot === true) lines.push({ key: 'quiz.clue.honeypot', vars: {} })
  return lines
}

/** What this particular guess teaches: a right guess says why, a wrong one says what was missed. */
export function guessFeedbackKey(guess: RiskLevel, actual: RiskLevel): string {
  return guess === actual ? `quiz.feedback.right_${actual}` : `quiz.feedback.${guess}_${actual}`
}

export function quizResult(answers: boolean[]): { right: number; total: number; messageKey: string } {
  const right = answers.filter(Boolean).length
  const total = answers.length
  const ratio = total ? right / total : 0
  const messageKey = ratio >= 0.8 ? 'quiz.result.great' : ratio >= 0.5 ? 'quiz.result.ok' : 'quiz.result.learn'
  return { right, total, messageKey }
}
