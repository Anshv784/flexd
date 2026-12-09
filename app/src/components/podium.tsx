import { Canvas, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia'
import { useEffect } from 'react'
import { View } from 'react-native'
import { useDerivedValue, useSharedValue, withDelay, withSpring } from 'react-native-reanimated'
import { C, F, tone } from '../constants/theme'
import type { Row } from '../lib/api'
import { displayName, money } from '../lib/format'
import { Avatar } from './ui/avatar'
import { Press, T } from './ui/base'

const DEPTH = 14

/** One extruded block: front face, top face and right side, rising from the floor. */
function Block({ x, w, h, floor, color, delay }: { x: number; w: number; h: number; floor: number; color: string; delay: number }) {
  const grow = useSharedValue(0)
  useEffect(() => {
    grow.value = withDelay(delay, withSpring(1, { damping: 13, stiffness: 90 }))
  }, [grow, delay])

  const front = useDerivedValue(() => {
    const top = floor - h * grow.value
    return Skia.PathBuilder.Make().addRect(Skia.XYWHRect(x, top, w, floor - top)).build()
  })
  const lid = useDerivedValue(() => {
    const top = floor - h * grow.value
    return Skia.PathBuilder.Make()
      .moveTo(x, top)
      .lineTo(x + DEPTH, top - DEPTH)
      .lineTo(x + w + DEPTH, top - DEPTH)
      .lineTo(x + w, top)
      .close()
      .build()
  })
  const side = useDerivedValue(() => {
    const top = floor - h * grow.value
    return Skia.PathBuilder.Make()
      .moveTo(x + w, top)
      .lineTo(x + w + DEPTH, top - DEPTH)
      .lineTo(x + w + DEPTH, floor - DEPTH)
      .lineTo(x + w, floor)
      .close()
      .build()
  })

  return (
    <>
      <Path path={side} color={`${color}88`} />
      <Path path={front}>
        <LinearGradient start={vec(0, floor - h)} end={vec(0, floor)} colors={[color, `${color}55`]} />
      </Path>
      <Path path={lid} color={color} />
    </>
  )
}

/** Top three, gold in the middle. */
export function Podium({ rows, width, onPress }: { rows: Row[]; width: number; onPress?: (r: Row) => void }) {
  const order = [rows[1], rows[0], rows[2]]
  const colors = [C.silver, C.gold, C.bronze]
  const heights = [78, 112, 58]
  const height = 300
  const floor = height - 6
  const gap = 12
  const w = (width - gap * 2 - DEPTH) / 3

  return (
    <View style={{ width, height }}>
      <Canvas style={{ position: 'absolute', width, height }}>
        {order.map((r, i) =>
          r ? (
            <Block key={r.wallet} x={i * (w + gap)} w={w} h={heights[i]} floor={floor} color={colors[i]} delay={[200, 0, 400][i]} />
          ) : null,
        )}
      </Canvas>
      {order.map((r, i) =>
        r ? (
          <Press
            key={r.wallet}
            onPress={() => onPress?.(r)}
            style={{ position: 'absolute', left: i * (w + gap), width: w, bottom: heights[i] + DEPTH + 10, alignItems: 'center', gap: 6 }}
          >
            <Avatar wallet={r.wallet} name={r.name} size={i === 1 ? 64 : 52} />
            <T numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 13 }}>
              {displayName(r.wallet, r.name)}
            </T>
            <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.display, fontSize: 16, color: tone(r.pnlUsd) }}>
              {money(r.pnlUsd)}
            </T>
          </Press>
        ) : null,
      )}
      {order.map((r, i) =>
        r ? (
          <View key={`n${r.wallet}`} style={{ position: 'absolute', left: i * (w + gap), width: w, bottom: 14, alignItems: 'center' }}>
            <T style={{ fontFamily: F.display, fontSize: 30, color: C.ink, opacity: 0.75 }}>{[2, 1, 3][i]}</T>
          </View>
        ) : null,
      )}
    </View>
  )
}
