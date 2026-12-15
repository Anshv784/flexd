import { router } from 'expo-router'
import { View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { C, F, RULE, tone } from '../constants/theme'
import type { Row } from '../lib/api'
import { compact, displayName, pct } from '../lib/format'
import { Avatar } from './ui/avatar'
import { Press, T } from './ui/base'

/** The league table: rank, player, PnL. Your row is printed in reverse. */
export function Standings({ rows, me, leagueId, limit, detail }: { rows: Row[]; me?: string; leagueId: number; limit?: number; detail?: boolean }) {
  let shown = limit ? rows.slice(0, limit) : rows
  const mine = rows.find((r) => r.wallet === me)
  if (limit && mine && !shown.includes(mine)) shown = [...shown.slice(0, limit - 1), mine]
  return (
    <View style={RULE}>
      {shown.map((r, i) => {
        const you = r.wallet === me
        const fg = you ? C.paper : C.ink
        return (
          <Animated.View key={r.wallet} entering={FadeInDown.delay(Math.min(i, 10) * 35)}>
            <Press onPress={() => router.push(`/receipt/${leagueId}/${r.wallet}`)} haptic="light" label={`${displayName(r.wallet, r.name)}, rank ${r.rank}`}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: detail ? 66 : 56,
                  paddingHorizontal: you ? 10 : 0,
                  backgroundColor: you ? C.ink : 'transparent',
                  borderBottomWidth: 1,
                  borderBottomColor: you ? C.ink : C.line,
                }}
              >
                <T style={{ fontFamily: F.display, fontSize: 26, lineHeight: 34, width: 36, color: you ? C.red : r.rank <= 3 ? C.ink : C.faint }}>{r.rank}</T>
                {detail ? <Avatar wallet={r.wallet} name={r.name} size={36} me={you} /> : null}
                <View style={{ flex: 1 }}>
                  <T numberOfLines={1} style={{ fontFamily: F.semibold, fontSize: 16, color: fg }}>
                    {you ? `You · ${displayName(r.wallet, r.name)}` : displayName(r.wallet, r.name)}
                  </T>
                  {detail ? (
                    <T numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 13, color: you ? '#BDB8AC' : C.dim }}>
                      {r.trades} trades{r.best ? ` · best ${r.best.symbol}` : ''}
                    </T>
                  ) : null}
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T style={{ fontFamily: F.monoBold, fontSize: 15, color: you ? (r.pnlUsd >= 0 ? C.upOnInk : C.downOnInk) : tone(r.pnlUsd) }}>{compact(r.pnlUsd)}</T>
                  {detail ? <T style={{ fontFamily: F.mono, fontSize: 11, color: you ? '#BDB8AC' : C.dim }}>{pct(r.roiBps)}</T> : null}
                </View>
              </View>
            </Press>
          </Animated.View>
        )
      })}
    </View>
  )
}

/** Small caps heading over a section, with an optional link on the right. */
export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 8, marginTop: 8 }}>
      <T style={{ fontFamily: F.display, fontSize: 22, lineHeight: 28, textTransform: 'uppercase' }}>{title}</T>
      {action ? (
        <Press onPress={onAction} haptic="none" style={{ minHeight: 40, justifyContent: 'center' }}>
          <T v="label" style={{ color: C.red }}>{action} ›</T>
        </Press>
      ) : null}
    </View>
  )
}
