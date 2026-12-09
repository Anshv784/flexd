import { Canvas, DashPathEffect, Line, Path, vec } from '@shopify/react-native-skia'
import { View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { C, F } from '../constants/theme'
import type { Row } from '../lib/api'
import { compact, displayName } from '../lib/format'
import type { SkyLook } from '../lib/sky'
import { Balloon } from './balloon'
import { Press, T } from './ui/base'
import { Sky } from './sky'

/** Rolling hills along the bottom of a sky. */
export function Hills({ width, height, top, night }: { width: number; height: number; top: number; night: boolean }) {
  const back = `M0 ${top + 18} C ${width * 0.2} ${top - 10}, ${width * 0.4} ${top + 26}, ${width * 0.62} ${top + 6} S ${width * 0.9} ${top - 6}, ${width} ${top + 12} L ${width} ${height} L 0 ${height} Z`
  const front = `M0 ${top + 40} C ${width * 0.25} ${top + 20}, ${width * 0.5} ${top + 52}, ${width * 0.72} ${top + 34} S ${width * 0.95} ${top + 30}, ${width} ${top + 44} L ${width} ${height} L 0 ${height} Z`
  return (
    <Canvas style={{ position: 'absolute', left: 0, top: 0, width, height }} pointerEvents="none">
      <Path path={back} color={night ? '#22304F' : '#A7CBA0'} />
      <Path path={front} color={night ? '#18233D' : '#83B27F'} />
    </Canvas>
  )
}

/**
 * The leaderboard as a sky. Each trader is a balloon flying at their PnL for the week:
 * up is profit, the dashed line is where everyone started, and the ones below it are landing.
 */
export function SkyBoard({
  rows,
  width,
  height,
  look,
  me,
  topInset = 0,
  onPress,
}: {
  rows: Row[]
  width: number
  height: number
  look: SkyLook
  me?: string
  topInset?: number
  onPress?: (r: Row) => void
}) {
  const shown = rows.slice(0, 9)
  const maxUp = Math.max(1, ...shown.map((r) => r.pnlUsd))
  const maxDown = Math.max(1, ...shown.map((r) => -r.pnlUsd))
  const anyDown = shown.some((r) => r.pnlUsd < 0)
  const top = topInset + 140
  const ground = height - 150
  const horizon = anyDown ? top + (ground - top) * 0.68 : ground
  // A gentle curve, so the middle of the table doesn't bunch up under the leader.
  const altitude = (v: number) =>
    v >= 0 ? horizon - Math.pow(v / maxUp, 0.6) * (horizon - top) : horizon + Math.pow(-v / maxDown, 0.6) * (ground - horizon)
  const col = (width - 40) / 3

  // Place each balloon, then push apart any that would overlap in the same column (order is kept).
  const placed = shown.map((r, i) => {
    const size = r.wallet === me ? 50 : r.rank === 1 ? 48 : 38
    const c = [1, 0, 2][i % 3]
    const x = 20 + c * col + (col - size) / 2 + (((i * 37) % 21) - 10)
    // The label's bottom edge marks the altitude.
    const y = Math.min(ground, altitude(r.pnlUsd)) - size * 1.4 - 22
    return { r, i, c, size, x, y, h: size * 1.4 + 44 }
  })
  for (const c of [0, 1, 2]) {
    const column = placed.filter((p) => p.c === c).sort((a, b) => a.y - b.y)
    for (let k = 1; k < column.length; k++) {
      const prev = column[k - 1]
      if (column[k].y < prev.y + prev.h) column[k].y = prev.y + prev.h
    }
  }

  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Sky look={look} width={width} height={height} clouds={2} />
      <Hills width={width} height={height} top={height - 120} night={look.night} />
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width, height }} pointerEvents="none">
        <Line p1={vec(0, horizon)} p2={vec(width, horizon)} color={look.ink} opacity={0.5} strokeWidth={1.2}>
          <DashPathEffect intervals={[6, 6]} />
        </Line>
      </Canvas>

      {placed.map(({ r, i, size, x, y }) => {
        const mine = r.wallet === me
        return (
          <Animated.View key={r.wallet} entering={FadeIn.delay(80 * i)} style={{ position: 'absolute', left: x - 20, width: size + 40, top: y, alignItems: 'center' }}>
            <Press onPress={() => onPress?.(r)} haptic="light" label={`${displayName(r.wallet, r.name)}, ${compact(r.pnlUsd)}`} style={{ alignItems: 'center' }}>
              <Balloon wallet={r.wallet} size={size} me={mine} delay={i * 260} />
              <View
                style={{
                  marginTop: 2,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 10,
                  backgroundColor: mine ? C.ink : '#FFFFFFE6',
                  flexDirection: 'row',
                  gap: 5,
                }}
              >
                <T style={{ fontFamily: F.bold, fontSize: 11, color: mine ? C.white : C.dim }}>{mine ? 'You' : `#${r.rank}`}</T>
                <T style={{ fontFamily: F.bold, fontSize: 11, color: mine ? '#FFD27A' : r.pnlUsd >= 0 ? C.up : C.down }}>{compact(r.pnlUsd)}</T>
              </View>
            </Press>
          </Animated.View>
        )
      })}
      <View pointerEvents="none" style={{ position: 'absolute', left: 4, top: horizon - 11, paddingHorizontal: 5, paddingVertical: 3, borderRadius: 8, backgroundColor: '#FFFFFFE6' }}>
        <T style={{ fontFamily: F.semibold, fontSize: 11, color: C.dim }}>$0</T>
      </View>
    </View>
  )
}
