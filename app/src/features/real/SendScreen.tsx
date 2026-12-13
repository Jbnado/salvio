import { PublicKey } from '@solana/web3.js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useMemo, useState } from 'react'
import { Linking, Modal, Pressable, StyleSheet, Switch, TextInput, View } from 'react-native'
import { CoachNote } from '../../components/CoachNote'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import { RealMoneyBanner } from '../../components/RealMoneyBanner'
import { RiskLight } from '../../components/RiskLight'
import { backOr } from '../../lib/nav'
import { isSkrName, isValidSolanaAddress } from '../../lib/address'
import { getRisk, resolveSkr } from '../../lib/api'
import { SOL_MINT } from '../../lib/balances'
import { BLOCKING, coachForSend, isLookalike } from '../../lib/coach'
import { formatAmount, shortAddress } from '../../lib/format'
import { buzz } from '../../lib/haptics'
import { t, useLocale } from '../../lib/i18n'
import { riskGate } from '../../lib/gates'
import { scoreRisk } from '../../lib/risk'
import { buildSplTransferTx, buildTransferTx, confirmOrThrow, toRawAmount } from '../../lib/tx'
import { classifyTxError, txErrorKey } from '../../lib/txErrors'
import { Banner, Body, Button, Card, Row, Screen, Small, Title } from '../../ui/kit'
import { colors, family, radius, space } from '../../ui/theme'
import { explorerTx, MAINNET } from '../../wallet/WalletProviders'
import { QrScanner } from '../scanner/QrScanner'
import { useWalletData } from './walletData'

export function SendScreen() {
  useLocale()
  const qc = useQueryClient()
  const { account, connection, signAndSendTransaction } = useMobileWallet()
  const owner = account?.address
  const wallet = useWalletData(connection, owner)
  const [mint, setMint] = useState(SOL_MINT)
  const [target, setTarget] = useState('')
  const [amount, setAmount] = useState('')
  const [scanning, setScanning] = useState(false)
  const [ack, setAck] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [failedSig, setFailedSig] = useState<string | null>(null)
  const [signature, setSignature] = useState<string | null>(null)

  const d = wallet.data
  const holding = d?.holdings.find((h) => h.mint === mint)
  const isSol = mint === SOL_MINT
  const decimals = isSol ? 9 : (d?.meta[mint]?.decimals ?? 0)
  const typed = target.trim()
  const skrName = isSkrName(typed) ? typed.toLowerCase() : null
  // Resolved fresh every time: the name decides where the money goes, and names can change hands.
  const skr = useQuery({
    queryKey: ['skr', skrName],
    queryFn: () => resolveSkr(skrName!),
    enabled: !!skrName,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
  const to = skrName ? (skr.data ?? '') : typed
  const targetOk = isValidSolanaAddress(to)
  const raw = toRawAmount(amount, decimals)
  const uiAmount = raw === null ? 0 : Number(raw) / 10 ** decimals
  const tooMuch = !!holding && uiAmount > holding.amount

  const destAccount = useQuery({
    queryKey: ['dest-ata', to, mint],
    queryFn: async () =>
      (await connection.getParsedTokenAccountsByOwner(new PublicKey(to), { mint: new PublicKey(mint) })).value.length >
      0,
    enabled: targetOk && !isSol,
  })
  const tokenRisk = useQuery({ queryKey: ['risk', mint], queryFn: () => getRisk(mint), enabled: !isSol })
  const risk = !isSol && tokenRisk.isSuccess ? scoreRisk(tokenRisk.data) : null
  const gate = riskGate(
    isSol ? 'none' : tokenRisk.isSuccess ? 'success' : tokenRisk.isError ? 'error' : 'loading',
    risk?.level ?? null,
  )

  const moments = useMemo(
    () =>
      d && targetOk && raw !== null
        ? coachForSend({
            target: to,
            known: d.known,
            mint,
            amount: uiAmount,
            solBalance: d.solBalance,
            destHasTokenAccount: isSol || destAccount.data !== false,
          })
        : [],
    [d, targetOk, raw, to, mint, uiAmount, isSol, destAccount.data],
  )
  const lookalikeOf = d && targetOk ? isLookalike(to, d.known) : null
  const blocked = moments.some((m) => BLOCKING.has(m))
  const needsAck = gate.needsAck || moments.includes('lookalike_address')
  const canSend =
    !!owner && targetOk && raw !== null && !tooMuch && !blocked && !gate.blocked && (!needsAck || ack) && !sending

  async function send() {
    if (!owner || raw === null) return
    setSending(true)
    setError(null)
    setFailedSig(null)
    let sig: string | undefined
    try {
      const dest = new PublicKey(to)
      const built = isSol
        ? await buildTransferTx(connection, owner, dest, Number(raw), { priority: true })
        : await buildSplTransferTx(connection, owner, dest, new PublicKey(mint), raw, decimals, d!.meta[mint].program, {
            priority: true,
          })
      sig = await signAndSendTransaction(built.transaction, built.minContextSlot)
      await confirmOrThrow(connection, { signature: sig, ...built.latestBlockhash })
      setSignature(sig)
      buzz('success')
      void qc.invalidateQueries({ queryKey: ['wallet'] })
    } catch (e) {
      buzz('danger')
      setError(t(txErrorKey(classifyTxError(e), 'mainnet')))
      // Once the wallet returned a signature the transaction may still land: show it instead of inviting a second send.
      if (sig) setFailedSig(sig)
      void qc.invalidateQueries({ queryKey: ['wallet'] })
    } finally {
      setSending(false)
    }
  }

  if (signature) {
    return (
      <Screen>
        <RealMoneyBanner />
        <Banner tone="success">
          {t('send.sent', { amount: formatAmount(uiAmount), symbol: holding?.symbol ?? '' })}
        </Banner>
        <Button kind="ghost" label={t('do.viewTx')} onPress={() => Linking.openURL(explorerTx(signature, MAINNET))} />
        <Button label={t('common.done')} onPress={() => backOr('/wallet')} />
      </Screen>
    )
  }

  return (
    <Screen>
      <RealMoneyBanner />
      <Title>{t('wallet.send')}</Title>

      <Small>{t('send.token')}</Small>
      <Row style={styles.wrap}>
        {(d?.holdings ?? []).map((h) => (
          <Pressable
            key={h.mint}
            onPress={() => {
              setMint(h.mint)
              setAck(false)
            }}
            style={[styles.chip, h.mint === mint && styles.chipOn]}
          >
            <Body style={h.mint === mint ? styles.chipTextOn : undefined}>{h.symbol}</Body>
          </Pressable>
        ))}
      </Row>
      {holding && (
        <Small>{t('send.available', { amount: formatAmount(holding.amount), symbol: holding.symbol })}</Small>
      )}
      {gate.unchecked && <Banner tone="warning">{t('risk.unchecked')}</Banner>}
      {risk && (
        <>
          <RiskLight level={risk.level} reasons={risk.reasons} compact={risk.level === 'green'} />
          <CoinGeckoAttribution />
        </>
      )}

      <Small>{t('do.send.to')}</Small>
      <TextInput
        style={[styles.input, typed !== '' && !skrName && !targetOk && styles.inputError]}
        value={target}
        onChangeText={(v) => {
          setTarget(v)
          setAck(false)
        }}
        placeholder={t('send.toPlaceholder')}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {typed !== '' && !skrName && !targetOk && <Small style={styles.err}>{t('scanner.notAddress')}</Small>}
      {skrName && skr.isLoading && <Small>{t('send.skr.resolving', { name: skrName })}</Small>}
      {skrName && skr.isError && <Small style={styles.err}>{t('send.skr.error')}</Small>}
      {skrName && skr.isSuccess && !targetOk && (
        <Small style={styles.err}>{t('send.skr.notFound', { name: skrName })}</Small>
      )}
      {skrName && targetOk && <Small>{t('send.skr.resolved', { name: skrName, address: shortAddress(to) })}</Small>}
      <Button kind="secondary" label={t('scanner.scanQr')} onPress={() => setScanning(true)} />

      <Small>{t('send.amount')}</Small>
      <TextInput
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        placeholder="0.0"
        keyboardType="decimal-pad"
      />
      {tooMuch && <Small style={styles.err}>{t('send.tooMuch')}</Small>}

      {moments.map((m) => (
        <CoachNote
          key={m}
          moment={m}
          vars={m === 'lookalike_address' && lookalikeOf ? { known: shortAddress(lookalikeOf) } : undefined}
        />
      ))}

      {targetOk && raw !== null && (
        <Card>
          <Small>{t('send.checkFull')}</Small>
          <Body style={styles.mono}>{to}</Body>
        </Card>
      )}

      {needsAck && (
        <Row>
          <Switch value={ack} onValueChange={setAck} />
          <Body style={styles.flex}>{t('coach.understand')}</Body>
        </Row>
      )}

      {error && <Banner tone="danger">{error}</Banner>}
      {failedSig && (
        <Button kind="ghost" label={t('do.viewTx')} onPress={() => Linking.openURL(explorerTx(failedSig, MAINNET))} />
      )}
      <Button label={t('coach.confirmWithWallet')} loading={sending} disabled={!canSend} onPress={send} />

      <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)}>
        <QrScanner
          onCancel={() => setScanning(false)}
          onAddress={(addr, amt) => {
            setTarget(addr)
            if (amt) setAmount(amt)
            setScanning(false)
          }}
        />
      </Modal>
      <View style={{ height: space.xl }} />
    </Screen>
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
  inputError: { borderColor: colors.danger },
  err: { color: colors.danger },
  mono: { fontFamily: 'SpaceMono', fontSize: 13 },
  flex: { flex: 1 },
})
