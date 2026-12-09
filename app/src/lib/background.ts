import AsyncStorage from '@react-native-async-storage/async-storage'
import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { createElement, useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { requestWidgetUpdate } from 'react-native-android-widget'
import { RankWidget, type WidgetData } from '../widget/rank-widget'
import { api, type Me } from './api'
import { displayName, money } from './format'

const TASK = 'flexd-rank-sync'
const K = { wallet: 'flexd.wallet', alerts: 'flexd.alerts', ranks: 'flexd.ranks', widget: 'flexd.widget' }

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
})

export async function rememberWallet(wallet: string | null) {
  if (wallet) await AsyncStorage.setItem(K.wallet, wallet)
  else await AsyncStorage.removeItem(K.wallet)
}

export async function readWidgetData(): Promise<WidgetData | null> {
  const raw = await AsyncStorage.getItem(K.widget)
  return raw ? (JSON.parse(raw) as WidgetData) : null
}

/** Pull the latest ranks, notify about anyone who passed you, refresh the widget. */
export async function syncRanks(): Promise<void> {
  const wallet = await AsyncStorage.getItem(K.wallet)
  if (!wallet) return
  const me = await api<Me>(`/api/me/${wallet}`)
  const prev = JSON.parse((await AsyncStorage.getItem(K.ranks)) ?? '{}') as Record<string, number>
  const next: Record<string, number> = {}
  const alerts = (await AsyncStorage.getItem(K.alerts)) === '1'

  for (const e of me.entries) {
    if (e.league.settled) continue
    next[e.league.address] = e.rank
    const was = prev[e.league.address]
    if (alerts && was && e.rank > was) {
      const board = await api<{ board: { rank: number; wallet: string; name: string | null }[] }>(`/api/leagues/${e.league.id}`).catch(() => null)
      const passer = board?.board.find((r) => r.rank === e.rank - 1)
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${passer ? displayName(passer.wallet, passer.name) : 'Someone'} just passed you`,
          body: `You're #${e.rank} in ${e.league.name} now. ${money(e.gapToNext, { sign: false })} to take it back.`,
          data: { url: `flexd://league/${e.league.id}` },
        },
        trigger: null,
      })
    }
  }
  await AsyncStorage.setItem(K.ranks, JSON.stringify(next))

  const main = me.entries.find((e) => e.league.kind === 'global' && !e.league.settled) ?? me.entries.find((e) => !e.league.settled)
  const data: WidgetData | null = main
    ? {
        league: main.league.name,
        rank: main.rank,
        of: main.of,
        pnl: money(main.pnlUsd),
        up: main.pnlUsd >= 0,
        updated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
    : null
  await AsyncStorage.setItem(K.widget, JSON.stringify(data))
  if (Platform.OS === 'android') {
    await requestWidgetUpdate({ widgetName: 'Rank', renderWidget: () => createElement(RankWidget, { data }) }).catch(() => undefined)
  }
}

TaskManager.defineTask(TASK, async () => {
  try {
    await syncRanks()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

export async function registerBackgroundSync() {
  if (Platform.OS !== 'android') return
  const status = await BackgroundTask.getStatusAsync()
  if (status !== BackgroundTask.BackgroundTaskStatus.Available) return
  if (!(await TaskManager.isTaskRegisteredAsync(TASK))) {
    await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 })
  }
}

export function useAlertsSetting(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(false)
  useEffect(() => {
    void AsyncStorage.getItem(K.alerts).then((v) => setOn(v === '1'))
  }, [])
  return [
    on,
    (v: boolean) => {
      setOn(v)
      void (async () => {
        if (v) {
          const { granted } = await Notifications.requestPermissionsAsync()
          if (!granted) {
            setOn(false)
            return
          }
        }
        await AsyncStorage.setItem(K.alerts, v ? '1' : '0')
        if (v) await syncRanks().catch(() => undefined)
      })()
    },
  ]
}
