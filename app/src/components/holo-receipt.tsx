import { Canvas, Circle, Fill, Group, RoundedRect, Shader, Skia } from '@shopify/react-native-skia'
import { DeviceMotion } from 'expo-sensors'
import { useEffect } from 'react'
import { View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated'
import { C, F, R } from '../constants/theme'
import { money, pct } from '../lib/format'
import { T } from './ui/base'

// Holographic foil: rainbow bands that slide with the tilt, plus a moving glare spot.
const FOIL = Skia.RuntimeEffect.Make(`
uniform float2 size;
uniform float2 tilt;
half4 main(float2 p) {
  float2 uv = p / size;
  float band = uv.x * 1.6 + uv.y * 0.9 + tilt.x * 1.8 - tilt.y * 1.2;
  half3 rainbow = half3(0.5 + 0.5 * cos(6.2831 * (band + half3(0.0, 0.33, 0.67))));
  float2 glare = float2(0.5 + tilt.x * 0.9, 0.35 - tilt.y * 0.9);
  float g = smoothstep(0.55, 0.0, distance(uv, glare));
  float stripes = 0.5 + 0.5 * sin((uv.x - uv.y) * 90.0 + tilt.x * 20.0);
  half a = 0.10 + 0.10 * stripes;
  return half4(rainbow * a + g * 0.28, a + g * 0.28);
}`)!

export interface ReceiptFace {
  name: string
  league: string
  pnlUsd: number
  roiBps: number
  rank: number
  of: number
  trades: number
  best: string | null
  hash: string
  seeker: boolean
}

/**
 * The receipt as a physical card: it tilts with the phone (DeviceMotion),
 * or with a drag when the phone has no motion sensor, and the foil follows.
 */
export function HoloReceipt({ face, width }: { face: ReceiptFace; width: number }) {
  const height = Math.round(width * 1.36)
  const rx = useSharedValue(0)
  const ry = useSharedValue(0)
  const dragging = useSharedValue(false)

  useEffect(() => {
    let base: { beta: number; gamma: number } | null = null
    DeviceMotion.setUpdateInterval(16)
    const sub = DeviceMotion.addListener(({ rotation }) => {
      if (!rotation || dragging.value) return
      base ??= { beta: rotation.beta, gamma: rotation.gamma }
      const clamp = (v: number) => Math.max(-0.35, Math.min(0.35, v))
      rx.value = withSpring(clamp(rotation.beta - base.beta), { damping: 20, stiffness: 120 })
      ry.value = withSpring(clamp(rotation.gamma - base.gamma), { damping: 20, stiffness: 120 })
    })
    return () => sub.remove()
  }, [rx, ry, dragging])

  const pan = Gesture.Pan()
    .onBegin(() => {
      dragging.value = true
    })
    .onUpdate((e) => {
      ry.value = Math.max(-0.4, Math.min(0.4, e.translationX / width))
      rx.value = Math.max(-0.4, Math.min(0.4, -e.translationY / height))
    })
    .onFinalize(() => {
      dragging.value = false
      rx.value = withSpring(0)
      ry.value = withSpring(0)
    })

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateX: `${rx.value}rad` }, { rotateY: `${ry.value}rad` }],
  }))
  const uniforms = useDerivedValue(() => ({ size: [width, height], tilt: [ry.value, rx.value] }))

  const up = face.pnlUsd >= 0
  const accent = up ? C.up : C.down
  const notches = Array.from({ length: Math.floor(width / 18) }, (_, i) => 9 + i * 18)

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ width, height }, cardStyle]}>
        <Canvas style={{ position: 'absolute', width, height }}>
          <RoundedRect x={0} y={0} width={width} height={height} r={R.xl} color={C.card} />
          <Group clip={Skia.RRectXY(Skia.XYWHRect(0, 0, width, height), R.xl, R.xl)}>
            <Circle cx={width * 0.95} cy={-20} r={width * 0.55} color={`${accent}22`} />
            <Fill>
              <Shader source={FOIL} uniforms={uniforms} />
            </Fill>
          </Group>
          {notches.map((x) => (
            <Circle key={x} cx={x} cy={height * 0.72} r={4} color={C.bg} />
          ))}
        </Canvas>

        <View style={{ flex: 1, padding: 24 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T style={{ fontFamily: F.display, fontSize: 22, letterSpacing: -0.5 }}>FLEXD</T>
            <View style={{ flex: 1 }} />
            {face.seeker ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderColor: accent, borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 10, height: 26 }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: accent }} />
                <T style={{ fontFamily: F.bold, fontSize: 11, letterSpacing: 0.8, color: accent }}>SEEKER OWNER</T>
              </View>
            ) : null}
          </View>

          <T v="caption" style={{ marginTop: 28 }} numberOfLines={1}>
            {face.name} · {face.league}
          </T>
          <T adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: F.display, fontSize: 64, letterSpacing: -3, color: accent, marginTop: 4 }}>
            {money(face.pnlUsd)}
          </T>
          <T style={{ fontFamily: F.display, fontSize: 22, color: accent }}>{pct(face.roiBps)} this week</T>

          <View style={{ flexDirection: 'row', marginTop: 28, gap: 28 }}>
            <Field label="Rank" value={`#${face.rank} of ${face.of}`} />
            <Field label="Trades" value={String(face.trades)} />
            <Field label="Best" value={face.best ?? '—'} />
          </View>

          <View style={{ flex: 1 }} />
          <View style={{ gap: 6 }}>
            <T v="label">Proof on Solana</T>
            <T v="mono" numberOfLines={1}>
              {face.hash.slice(0, 32)}
            </T>
            <T v="mono" style={{ color: C.faint }}>
              Data by CoinGecko API
            </T>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 4, flexShrink: 1 }}>
      <T v="label">{label}</T>
      <T numberOfLines={1} style={{ fontFamily: F.display, fontSize: 18 }}>
        {value}
      </T>
    </View>
  )
}
