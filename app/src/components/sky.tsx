import { BlurMask, Canvas, Circle, Group, LinearGradient, Oval, Rect, vec } from '@shopify/react-native-skia'
import { useEffect, useMemo } from 'react'
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import type { SkyLook } from '../lib/sky'

/** One soft cloud made of overlapping puffs, drifting slowly to the right. */
function Cloud({ y, scale, width, speed, offset, opacity }: { y: number; scale: number; width: number; speed: number; offset: number; opacity: number }) {
  const drift = useSharedValue(0)
  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: speed, easing: Easing.linear }), -1, false)
  }, [drift, speed])
  const span = width + 240 * scale
  const transform = useDerivedValue(() => [{ translateX: ((offset + drift.value) % 1) * span - 200 * scale }, { translateY: y }, { scale }])
  return (
    <Group transform={transform} opacity={opacity}>
      <Oval x={0} y={22} width={150} height={40} color="#FFFFFF" />
      <Circle cx={48} cy={28} r={26} color="#FFFFFF" />
      <Circle cx={86} cy={20} r={32} color="#FFFFFF" />
      <Circle cx={118} cy={34} r={20} color="#FFFFFF" />
      <BlurMask blur={3} style="normal" />
    </Group>
  )
}

/**
 * The backdrop for every sky screen. Sun position and colors come from how far
 * through the league week we are, so the sky itself tells you how much time is left.
 */
export function Sky({ look, width, height, clouds = 3, sun = true, sunScale = 1 }: { look: SkyLook; width: number; height: number; clouds?: number; sun?: boolean; sunScale?: number }) {
  const stars = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => {
        const r = Math.sin(i * 12.9898) * 43758.5453
        const f = r - Math.floor(r)
        const g = Math.sin(i * 78.233) * 12345.678
        return { x: f * width, y: (g - Math.floor(g)) * height * 0.6, s: 0.6 + (i % 3) * 0.5 }
      }),
    [width, height],
  )
  const sx = look.sun.x * width
  const sy = look.sun.y * height

  return (
    <Canvas style={{ position: 'absolute', left: 0, top: 0, width, height }} pointerEvents="none">
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[look.top, look.mid, look.low]} positions={[0, 0.62, 1]} />
      </Rect>
      {look.night ? stars.map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.s} color="#FFFFFF" opacity={0.75} />) : null}
      {sun ? (
        <Group>
          <Circle cx={sx} cy={sy} r={(look.sun.moon ? 46 : 70) * sunScale} color={look.sun.moon ? '#E8ECFF' : '#FFE2A3'} opacity={0.35}>
            <BlurMask blur={24} style="normal" />
          </Circle>
          <Circle cx={sx} cy={sy} r={(look.sun.moon ? 18 : 26) * sunScale} color={look.sun.moon ? '#F3F1E7' : '#FFD27A'} />
          {look.sun.moon ? <Circle cx={sx + 7 * sunScale} cy={sy - 5 * sunScale} r={16 * sunScale} color={look.top} /> : null}
        </Group>
      ) : null}
      {Array.from({ length: clouds }, (_, i) => (
        <Cloud
          key={i}
          y={height * (0.18 + 0.22 * i)}
          scale={[0.9, 0.6, 1.15][i % 3]}
          width={width}
          speed={[90_000, 140_000, 70_000][i % 3]}
          offset={[0.1, 0.55, 0.8][i % 3]}
          opacity={look.night ? 0.12 : [0.85, 0.6, 0.75][i % 3]}
        />
      ))}
    </Canvas>
  )
}
