import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useMemo, useState } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import { CoinGeckoAttribution } from '../../components/CoinGeckoAttribution'
import { RealMoneyBanner } from '../../components/RealMoneyBanner'
import { getTokensChunked, fetchAllTokenAccounts, useWalletData } from './walletData'
import { backOr } from '../../lib/nav'
import { LAMPORTS_PER_SOL, SOL_MINT } from '../../lib/balances'
import { burnable, checkupActions, planCheckup, type CheckupPlan, type CheckupSection } from '../../lib/checkup'
import { formatAmount, formatSol, shortAddress } from '../../lib/format'
import { t, useLocale } from '../../lib/i18n'
import { buildCheckupTxs, CHECKUP_ACTIONS_PER_TX, confirmOrThrow } from '../../lib/tx'
import { classifyTxError, txErrorKey } from '../../lib/txErrors'
import { Banner, Body, Button, Card, Mono, Perforation, Row, Screen, Small, Title } from '../../ui/kit'
import { colors, font } from '../../ui/theme'
import { explorerTx, MAINNET } from '../../wallet/WalletProviders'
import { useMoney } from '../../state/currency'

type Section = CheckupSection
const SECTIONS: Section[] = ['empty', 'wrapped', 'junk', 'delegations']
/** Below this the wallet cannot pay the network fee for the fixes. */
const MIN_FEE_LAMPORTS = 10_000
/** Wallets cap how many transactions one approval can carry: big clean-ups go in rounds. */
const TXS_PER_APPROVAL = 5
const FIXES_PER_ROUND = TXS_PER_APPROVAL * CHECKUP_ACTIONS_PER_TX

/** Wallet check-up: SOL stuck in empty accounts, wrapped SOL, spam to burn, and permissions someone could use to drain you. */
export function CheckupScreen() {
  const { formatUsd } = useMoney()
  useLocale()
  const qc = useQueryClient()
  const { account, connection, signAndSendTransactions } = useMobileWallet()
  const owner = account?.address
  const wallet = useWalletData(connection, owner)
  const accounts = useQuery({
    queryKey: ['checkup', owner?.toBase58()],
    queryFn: () => fetchAllTokenAccounts(connection, owner!),
    enabled: !!owner,
  })

  // Only real spam signals make a token burnable; a missing price alone just keeps it hidden.
  const spam = useMemo(
    () => new Map((wallet.data?.hidden ?? []).filter((h) => burnable(h.reasons)).map((h) => [h.holding.mint, h])),
    [wallet.data],
  )
  const plan: CheckupPlan | null = useMemo(
    () =>
      accounts.data && wallet.data && owner ? planCheckup(accounts.data, owner.toBase58(), new Set(spam.keys())) : null,
    [accounts.data, wallet.data, owner, spam],
  )
  const mints = useMemo(() => [...new Set([SOL_MINT, ...(accounts.data ?? []).map((a) => a.mint)])], [accounts.data])
  const prices = useQuery({
    queryKey: ['checkup-prices', mints.join(',')],
    queryFn: () => getTokensChunked(mints),
    enabled: !!accounts.data,
  })
  const symbolOf = (mint: string) => prices.data?.find((p) => p.address === mint)?.symbol ?? shortAddress(mint)
  const solPrice = prices.data?.find((p) => p.address === SOL_MINT)?.priceUsd ?? null

  // Everything starts selected except spam: burning is final, so the person ticks it on purpose.
  const [off, setOff] = useState<Set<string>>(new Set())
  const [junkOn, setJunkOn] = useState<Set<string>>(new Set())
  const selected = (section: Section, pubkey: string) => (section === 'junk' ? junkOn.has(pubkey) : !off.has(pubkey))
  const toggle = (section: Section, pubkey: string) => {
    const set = section === 'junk' ? junkOn : off
    const next = new Set(set)
    next.has(pubkey) ? next.delete(pubkey) : next.add(pubkey)
    ;(section === 'junk' ? setJunkOn : setOff)(next)
  }

  const [fixing, setFixing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ signatures: string[]; lamports: number; more: boolean } | null>(null)

  const chosen = plan
    ? SECTIONS.flatMap((s) =>
        plan[s].filter((i) => selected(s, i.account.pubkey)).map((i) => ({ section: s, item: i })),
      )
    : []
  const round = chosen.slice(0, FIXES_PER_ROUND)
  const roundLamports = round
    .filter((c) => c.section !== 'delegations')
    .reduce((sum, c) => sum + c.item.account.lamports, 0)
  const lowFee = (wallet.data?.solBalance ?? 0) * LAMPORTS_PER_SOL < MIN_FEE_LAMPORTS

  async function fix() {
    if (!owner || !round.length) return
    setFixing(true)
    setError(null)
    try {
      const built = await buildCheckupTxs(
        connection,
        owner,
        checkupActions(round.map((c) => ({ section: c.section, account: c.item.account }))),
      )
      const signatures = await signAndSendTransactions(built.transactions, built.minContextSlot)
      for (const signature of signatures) await confirmOrThrow(connection, { signature, ...built.latestBlockhash })
      setDone({ signatures, lamports: roundLamports, more: chosen.length > round.length })
    } catch (e) {
      setError(t(txErrorKey(classifyTxError(e), 'mainnet')))
    } finally {
      setFixing(false)
      void qc.invalidateQueries({ queryKey: ['wallet'] })
      void qc.invalidateQueries({ queryKey: ['checkup'] })
    }
  }

  if (!owner) {
    return (
      <Screen>
        <Title>{t('checkup.title')}</Title>
        <Body muted>{t('checkup.connectFirst')}</Body>
        <Button label={t('common.back')} onPress={() => backOr('/wallet')} />
      </Screen>
    )
  }

  if (done) {
    return (
      <Screen>
        <RealMoneyBanner />
        <Banner tone="success">
          {done.lamports > 0
            ? t('checkup.recovered', {
                sol: formatSol(done.lamports / LAMPORTS_PER_SOL),
                usd: formatUsd(solPrice === null ? null : (done.lamports / LAMPORTS_PER_SOL) * solPrice),
              })
            : t('checkup.fixed')}
        </Banner>
        {done.signatures.map((s) => (
          <Button key={s} kind="ghost" label={t('do.viewTx')} onPress={() => Linking.openURL(explorerTx(s, MAINNET))} />
        ))}
        {done.more ? (
          <Button
            label={t('checkup.nextRound')}
            onPress={() => {
              setDone(null)
              void accounts.refetch()
            }}
          />
        ) : (
          <Button label={t('common.done')} onPress={() => backOr('/wallet')} />
        )}
      </Screen>
    )
  }

  const loading = accounts.isLoading || wallet.isLoading
  return (
    <Screen>
      <RealMoneyBanner />
      <Title>{t('checkup.title')}</Title>
      <Body muted>{t('checkup.subtitle')}</Body>

      {loading && <Body muted>{t('checkup.scanning')}</Body>}
      {(accounts.isError || wallet.isError) && <Banner tone="danger">{t('wallet.loadError')}</Banner>}

      {plan && (
        <Card torn>
          {plan.issues === 0 ? (
            <Row>
              <View style={styles.cleanIcon} accessible accessibilityLabel={t('checkup.stampClean')}>
                <MaterialIcons name="check" size={30} color={colors.onPrimary} />
              </View>
              <Body style={[styles.bold, styles.flex]}>{t('checkup.clean')}</Body>
            </Row>
          ) : (
            <>
              <Small>{t('checkup.canRecover')}</Small>
              <Mono bold style={styles.recover}>
                {formatSol(plan.recoverLamports / LAMPORTS_PER_SOL)}
              </Mono>
              {solPrice !== null && (
                <Mono style={styles.recoverUsd}>
                  ≈ {formatUsd((plan.recoverLamports / LAMPORTS_PER_SOL) * solPrice)}
                </Mono>
              )}
              <Perforation />
              <Small>{t('checkup.issues', { count: plan.issues })}</Small>
            </>
          )}
        </Card>
      )}

      {plan &&
        SECTIONS.filter((s) => plan[s].length > 0).map((s) => (
          <Card key={s}>
            <Body style={styles.bold}>{t(`checkup.${s}.title`, { count: plan[s].length })}</Body>
            <Small>{t(`checkup.${s}.why`)}</Small>
            {plan[s].map((item) => {
              const a = item.account
              const on = selected(s, a.pubkey)
              const reasons = spam.get(a.mint)?.reasons ?? []
              return (
                <Pressable key={a.pubkey} onPress={() => toggle(s, a.pubkey)} style={styles.item}>
                  <MaterialIcons
                    name={on ? 'check-box' : 'check-box-outline-blank'}
                    size={24}
                    color={on ? colors.primary : colors.textSubtle}
                  />
                  <View style={styles.flex}>
                    <Body>
                      {a.isNative ? 'SOL' : symbolOf(a.mint)}
                      {a.uiAmount > 0 && s !== 'wrapped' ? ` · ${formatAmount(a.uiAmount)}` : ''}
                    </Body>
                    {s === 'delegations' && (
                      <Small>{t('checkup.delegations.who', { who: shortAddress(a.delegate ?? '') })}</Small>
                    )}
                    {s === 'junk' && reasons.length > 0 && (
                      <Small>{reasons.map((r) => t(`spam.reason.${r}`)).join(' · ')}</Small>
                    )}
                  </View>
                  {s !== 'delegations' && <Mono style={styles.plus}>+{formatSol(a.lamports / LAMPORTS_PER_SOL)}</Mono>}
                </Pressable>
              )
            })}
          </Card>
        ))}

      {plan && plan.issues > 0 && (
        <>
          {chosen.some((c) => c.section === 'junk') && <Banner tone="warning">{t('checkup.burnWarning')}</Banner>}
          {lowFee && <Banner tone="warning">{t('checkup.lowFee')}</Banner>}
          {error && <Banner tone="danger">{error}</Banner>}
          <Button
            label={
              chosen.length > round.length
                ? t('checkup.fixRound', { count: round.length, total: chosen.length })
                : t('checkup.fix', { count: chosen.length })
            }
            disabled={!round.length || lowFee}
            loading={fixing}
            onPress={fix}
          />
          <Small>{t('checkup.oneApproval')}</Small>
        </>
      )}
      <CoinGeckoAttribution />
    </Screen>
  )
}

const styles = StyleSheet.create({
  cleanIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bold: { fontWeight: '700' },
  flex: { flex: 1 },
  recover: { fontSize: 34, letterSpacing: -1, lineHeight: 40, color: colors.success },
  recoverUsd: { fontSize: 15, color: colors.textMuted },
  plus: { fontSize: 13, color: colors.success },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  small: { fontSize: font.small },
})
