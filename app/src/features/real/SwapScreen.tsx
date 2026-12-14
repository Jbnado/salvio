import { type ParsedAccountData, PublicKey, VersionedTransaction } from '@solana/web3.js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { Buffer } from 'buffer'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, Pressable, StyleSheet, Switch, TextInput } from 'react-native'
import { CoachNote } from '../../components/CoachNote'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import { RealMoneyBanner } from '../../components/RealMoneyBanner'
import { RiskLight } from '../../components/RiskLight'
import { backOr } from '../../lib/nav'
import { ApiError, getRisk, getSwapQuote, getSwapTx } from '../../lib/api'
import { BONK_MINT, JUP_MINT, SOL_MINT, USDC_MINT } from '../../lib/balances'
import { BLOCKING, coachForSwap } from '../../lib/coach'
import { formatAmount, formatShare } from '../../lib/format'
import { buzz } from '../../lib/haptics'
import { t, useLocale } from '../../lib/i18n'
import { resolveSwapOutput, riskGate, swapPreset } from '../../lib/gates'
import { scoreRisk } from '../../lib/risk'
import { confirmOrThrow, toRawAmount } from '../../lib/tx'
import { classifyTxError, connectErrorKey, txErrorKey } from '../../lib/txErrors'
import { dryRunSwap, judgeSwapSimulation, minReceived } from '../../lib/swapGuard'
import type { SwapQuote } from '../../lib/types'
import { Banner, Body, Button, Card, Row, Screen, Small, Title } from '../../ui/kit'
import { colors, family, radius } from '../../ui/theme'
import { explorerTx, MAINNET } from '../../wallet/WalletProviders'
import { useWalletData } from './walletData'

const OUTPUTS = [
  { mint: USDC_MINT, symbol: 'USDC' },
  { mint: BONK_MINT, symbol: 'BONK' },
  { mint: JUP_MINT, symbol: 'JUP' },
]
const SLIPPAGES = [50, 100, 300]

export function SwapScreen() {
  useLocale()
  const qc = useQueryClient()
  const { account, connect, connection, signAndSendTransaction } = useMobileWallet()
  const owner = account?.address
  const wallet = useWalletData(connection, owner)
  const { mint: preset } = useLocalSearchParams<{ mint?: string }>()
  const [initial] = useState(() =>
    swapPreset(
      typeof preset === 'string' ? preset : undefined,
      OUTPUTS.map((o) => o.mint),
      USDC_MINT,
    ),
  )
  const [outMint, setOutMint] = useState(initial.outMint)
  const [customMint, setCustomMint] = useState(initial.customMint)
  const [amount, setAmount] = useState('0.01')
  const [slippageBps, setSlippageBps] = useState(50)
  const [quote, setQuote] = useState<SwapQuote | null>(null)
  const [quoting, setQuoting] = useState(false)
  const [ack, setAck] = useState(false)
  const [swapping, setSwapping] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [failedSig, setFailedSig] = useState<string | null>(null)
  const [signature, setSignature] = useState<string | null>(null)

  const { mint: output, invalid: invalidMint } = resolveSwapOutput(customMint, outMint)
  const lamports = toRawAmount(amount, 9)

  const outDecimals = useQuery({
    queryKey: ['decimals', output],
    enabled: !!output,
    queryFn: async () => {
      const info = await connection.getParsedAccountInfo(new PublicKey(output!))
      return ((info.value?.data as ParsedAccountData | undefined)?.parsed?.info?.decimals as number | undefined) ?? null
    },
  })
  const outRisk = useQuery({ queryKey: ['risk', output], queryFn: () => getRisk(output!), enabled: !!output })
  const risk = outRisk.isSuccess ? scoreRisk(outRisk.data) : null
  const gate = riskGate(outRisk.isSuccess ? 'success' : outRisk.isError ? 'error' : 'loading', risk?.level ?? null)

  const d = wallet.data
  const solBalance = d?.solBalance ?? 0
  const outputHeld = !!d && !!output && (!!d.meta[output] || d.holdings.some((h) => h.mint === output))
  const moments = quote && d ? coachForSwap({ quote, solBalance, outputMintHeld: outputHeld }) : []
  const noSol = !!d && solBalance === 0
  const notEnough = lamports !== null && Number(lamports) / 1e9 > solBalance
  const needsAck = gate.needsAck
  const canSwap =
    !!quote &&
    !!output &&
    !gate.blocked &&
    !!owner &&
    !noSol &&
    !notEnough &&
    !moments.some((m) => BLOCKING.has(m)) &&
    (!needsAck || ack) &&
    !swapping

  async function getQuote() {
    if (lamports === null || !output) return
    setQuoting(true)
    setError(null)
    setQuote(null)
    try {
      setQuote(
        await getSwapQuote({ inputMint: SOL_MINT, outputMint: output, amount: lamports.toString(), slippageBps }),
      )
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'no_route' ? t('swap.noRoute') : t('swap.quoteError'))
    } finally {
      setQuoting(false)
    }
  }

  async function swap() {
    if (!quote || !owner) return
    setSwapping(true)
    setError(null)
    setFailedSig(null)
    let sig: string | undefined
    try {
      const built = await getSwapTx(quote.raw, owner.toBase58())
      const tx = VersionedTransaction.deserialize(Uint8Array.from(Buffer.from(built.txBase64, 'base64')))
      // Before the wallet opens: dry-run the exact transaction and compare it with what the quote showed.
      const verdict = judgeSwapSimulation(
        await dryRunSwap(connection, tx, owner).catch(() => null),
        Number(quote.inAmount),
      )
      if (verdict === 'would_fail' || verdict === 'takes_too_much') {
        buzz('danger')
        setError(t(verdict === 'would_fail' ? 'swap.sim.wouldFail' : 'swap.sim.tooMuch'))
        setQuote(null)
        return
      }
      const slot = await connection.getSlot()
      sig = await signAndSendTransaction(tx, slot)
      await confirmOrThrow(connection, {
        signature: sig,
        blockhash: tx.message.recentBlockhash,
        lastValidBlockHeight: built.lastValidBlockHeight,
      })
      setSignature(sig)
      buzz('success')
      void qc.invalidateQueries({ queryKey: ['wallet'] })
    } catch (e) {
      buzz('danger')
      const kind = classifyTxError(e)
      setError(t(txErrorKey(kind, 'mainnet')))
      if (sig) setFailedSig(sig)
      if (kind === 'failed_onchain') setQuote(null) // usually the price moved past the slippage: force a fresh quote
      void qc.invalidateQueries({ queryKey: ['wallet'] })
    } finally {
      setSwapping(false)
    }
  }

  const outSymbol = OUTPUTS.find((o) => o.mint === output)?.symbol ?? outRisk.data?.symbol ?? '?'
  const outUi = quote && typeof outDecimals.data === 'number' ? Number(quote.outAmount) / 10 ** outDecimals.data : null
  const minRaw = quote ? minReceived(quote.outAmount, quote.slippageBps) : null
  const minUi = minRaw !== null && typeof outDecimals.data === 'number' ? minRaw / 10 ** outDecimals.data : null

  if (signature) {
    return (
      <Screen>
        <RealMoneyBanner />
        <Banner tone="success">{t('swap.done')}</Banner>
        <Button kind="ghost" label={t('do.viewTx')} onPress={() => Linking.openURL(explorerTx(signature, MAINNET))} />
        <Button label={t('common.done')} onPress={() => backOr('/wallet')} />
      </Screen>
    )
  }

  return (
    <Screen>
      <RealMoneyBanner />
      <Title>{t('wallet.swap')}</Title>
      {!owner && (
        <Button
          kind="secondary"
          label={t('do.connect')}
          onPress={() => {
            connect().catch((e) => setError(t(connectErrorKey(classifyTxError(e)))))
          }}
        />
      )}

      <Small>{t('swap.from')}</Small>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={(v) => {
          setAmount(v)
          setQuote(null)
        }}
        keyboardType="decimal-pad"
      />
      {d && <Small>{t('send.available', { amount: formatAmount(solBalance), symbol: 'SOL' })}</Small>}
      {notEnough && <Small style={styles.err}>{t('send.tooMuch')}</Small>}

      <Small>{t('swap.to')}</Small>
      <Row style={styles.wrap}>
        {OUTPUTS.map((o) => (
          <Chip
            key={o.mint}
            label={o.symbol}
            on={!customMint && o.mint === outMint}
            onPress={() => {
              setCustomMint('')
              setOutMint(o.mint)
              setQuote(null)
              setAck(false)
            }}
          />
        ))}
      </Row>
      <TextInput
        style={styles.input}
        value={customMint}
        onChangeText={(v) => {
          setCustomMint(v)
          setQuote(null)
          setAck(false)
        }}
        placeholder={t('swap.customMint')}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {invalidMint && <Small style={styles.err}>{t('scanner.notAddress')}</Small>}
      {gate.unchecked && <Banner tone="warning">{t('risk.unchecked')}</Banner>}
      {risk && (
        <>
          <RiskLight level={risk.level} reasons={risk.reasons} compact={risk.level === 'green'} />
          <CoinGeckoAttribution />
        </>
      )}

      <Small>{t('swap.slippage')}</Small>
      <Row>
        {SLIPPAGES.map((bps) => (
          <Chip
            key={bps}
            label={formatShare(bps / 100).replace(/[.,]0%$/, '%')}
            on={bps === slippageBps}
            onPress={() => {
              setSlippageBps(bps)
              setQuote(null)
            }}
          />
        ))}
      </Row>

      <Button
        kind="secondary"
        label={t('swap.getQuote')}
        loading={quoting}
        disabled={lamports === null || !output}
        onPress={getQuote}
      />

      {quote && (
        <Card>
          <Body style={styles.bold}>
            {t('swap.youGet', { amount: outUi === null ? '…' : formatAmount(outUi), symbol: outSymbol })}
          </Body>
          {minUi !== null && <Small>{t('swap.minReceived', { amount: formatAmount(minUi), symbol: outSymbol })}</Small>}
          <Small>{t('swap.route', { route: quote.routeLabel || 'Jupiter' })}</Small>
          <Small>{t('swap.impact', { pct: quote.priceImpactPct })}</Small>
        </Card>
      )}

      {moments.map((m) => (
        <CoachNote key={m} moment={m} />
      ))}
      {noSol && <Banner tone="warning">{t('swap.needSol')}</Banner>}

      {needsAck && quote && (
        <Row>
          <Switch value={ack} onValueChange={setAck} />
          <Body style={styles.flex}>{t('coach.understand')}</Body>
        </Row>
      )}

      {error && <Banner tone="danger">{error}</Banner>}
      {failedSig && (
        <Button kind="ghost" label={t('do.viewTx')} onPress={() => Linking.openURL(explorerTx(failedSig, MAINNET))} />
      )}
      <Button label={t('coach.confirmWithWallet')} loading={swapping} disabled={!canSwap} onPress={swap} />
    </Screen>
  )
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress(): void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Body style={on ? styles.chipTextOn : undefined}>{label}</Body>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: { flexWrap: 'wrap' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTextOn: { color: colors.onPrimary, fontWeight: '700' },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 15,
    fontFamily: family.mono,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  err: { color: colors.danger },
  bold: { fontWeight: '700' },
  flex: { flex: 1 },
})
