import AsyncStorage from '@react-native-async-storage/async-storage'
import { Connection, PublicKey } from '@solana/web3.js'
import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { requestWidgetUpdate } from 'react-native-android-widget'
import { getTokensChunked, fetchHoldings } from '../features/real/walletData'
import { getGainers, getRisk, getSignals } from '../lib/api'
import { initCurrency } from '../lib/currency'
import { getLocale, loadLocale, t } from '../lib/i18n'
import type { PortfolioSummary } from '../lib/portfolio'
import { loadWatchlist } from '../lib/watchlist'
import { MAINNET } from '../wallet/networks'
import { GAINERS_KEY } from '../widget/gainers'
import { GainersWidget, GAINERS_WIDGET_NAME } from '../widget/GainersWidget'
import { PortfolioWidget, WIDGET_NAME } from '../widget/PortfolioWidget'
import { type DailyDeps, runDaily, SUMMARY_KEY } from './daily'

export const DAILY_TASK = 'salvio-daily'
export const CHANNEL_ID = 'daily'

export function realDailyDeps(): DailyDeps {
  const connection = new Connection(MAINNET.endpoint, 'confirmed')
  return {
    now: () => new Date(),
    getItem: (k) => AsyncStorage.getItem(k),
    setItem: (k, v) => AsyncStorage.setItem(k, v),
    loadWatchlist,
    fetchWatch: getTokensChunked,
    fetchHoldings: async (owner) => (await fetchHoldings(connection, new PublicKey(owner))).holdings,
    fetchSignals: getSignals,
    fetchLiquidity: async (mint) => (await getRisk(mint))?.liquidityUsd ?? null,
    notify: async (n) => {
      const { status } = await Notifications.getPermissionsAsync()
      if (status !== 'granted') return // user said no: the app keeps working without notifications
      await Notifications.scheduleNotificationAsync({
        content: { title: t(n.titleKey, n.vars), body: t(n.bodyKey, n.vars), data: { url: n.url } },
        trigger: { channelId: CHANNEL_ID },
      })
    },
    updateWidget: async (summary) => {
      await requestWidgetUpdate({
        widgetName: WIDGET_NAME,
        renderWidget: () => <PortfolioWidget summary={summary} />,
        widgetNotFound: () => {},
      })
    },
  }
}

export async function runDailyNow() {
  await loadLocale()
  await initCurrency(getLocale())
  await Promise.all([runDaily(realDailyDeps()), refreshGainers()])
}

/** Fetches Solana's top risers and redraws the "Rising on Solana" widget; offline, it keeps the last list. */
export async function refreshGainers() {
  try {
    const tokens = await getGainers()
    await AsyncStorage.setItem(GAINERS_KEY, JSON.stringify(tokens))
    await requestWidgetUpdate({
      widgetName: GAINERS_WIDGET_NAME,
      renderWidget: () => <GainersWidget tokens={tokens} />,
      widgetNotFound: () => {},
    })
  } catch {
    // no network now: the widget keeps its last list until the next run
  }
}

export async function cachedSummary(): Promise<PortfolioSummary | null> {
  const raw = await AsyncStorage.getItem(SUMMARY_KEY)
  return raw ? (JSON.parse(raw) as PortfolioSummary) : null
}

// Must be defined at module scope: the OS can start the JS runtime just for this task.
TaskManager.defineTask(DAILY_TASK, async () => {
  try {
    await runDailyNow()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

export async function setupDaily() {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Daily summary & big moves',
    importance: Notifications.AndroidImportance.DEFAULT,
  })
  if (!(await TaskManager.isTaskRegisteredAsync(DAILY_TASK))) {
    await BackgroundTask.registerTaskAsync(DAILY_TASK, { minimumInterval: 15 })
  }
}
