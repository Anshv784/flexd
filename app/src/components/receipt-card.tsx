import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia'
import { DeviceMotion } from 'expo-sensors'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated'
import { C, F, R, tone } from '../constants/theme'
import { money, pct } from '../lib/format'
import { T } from './ui/base'

export interface ReceiptFace {
  wallet: string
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
  when: string
}

/**
 * The receipt: a printed result slip with a tear line and a proof stub.
 * It tilts with the phone (motion sensor only, so it never fights the scroll).
 */
export function ReceiptCard({ face, width, mine }: { face: ReceiptFace; width: number; mine?: boolean }) {
  const rx = useSharedValue(0)
  const ry = useSharedValue(0)

  useEffect(() => {
    let base: { beta: number; gamma: number } | null = null
    DeviceMotion.setUpdateInterval(33)
    const sub = DeviceMotion.addListener(({ rotation }) => {
      if (!rotation) return
      base ??= { beta: rotation.beta, gamma: rotation.gamma }
      const clamp = (v: number) => Math.max(-0.22, Math.min(0.22, v))
      rx.value = withSpring(clamp(rotation.beta - base.beta), { damping: 20, stiffness: 110 })
      ry.value = withSpring(clamp(rotation.gamma - base.gamma), { damping: 20, stiffness: 110 })
    })
    return () => sub.remove()
  }, [rx, ry])

  const tilt = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateX: `${-rx.value}rad` }, { rotateY: `${ry.value}rad` }],
  }))
  const glare = useDerivedValue(() => vec(width * (0.5 + ry.value * 2.2), 220 + rx.value * 700))

  const up = face.pnlUsd >= 0
  const notches = Array.from({ length: Math.floor((width - 40) / 14) }, (_, i) => 26 + i * 14)

  return (
    <Animated.View style={[{ width, borderRadius: R.xl, backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, overflow: 'hidden' }, tilt]}>
      <View style={{ backgroundColor: mine ? C.red : C.ink, padding: 18, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T style={{ fontFamily: F.monoBold, fontSize: 11, letterSpacing: 1.6, color: C.paper }}>FLEXD · RESULT SLIP</T>
          <T style={{ fontFamily: F.monoBold, fontSize: 11, letterSpacing: 1.2, color: C.paper, opacity: 0.85 }}>{face.when.toUpperCase()}</T>
        </View>
        <T style={{ fontFamily: F.display, fontSize: 34, lineHeight: 42, color: C.paper, textTransform: 'uppercase' }} numberOfLines={1} adjustsFontSizeToFit>
          {face.league}
        </T>
      </View>

      <View style={{ padding: 20, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="label">Player</T>
          {face.seeker ? (
            <View style={{ paddingHorizontal: 6, height: 20, borderRadius: 3, justifyContent: 'center', backgroundColor: C.ink }}>
              <T style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 1, color: C.paper }}>VERIFIED SEEKER</T>
            </View>
          ) : null}
        </View>
        <T style={{ fontFamily: F.bold, fontSize: 20 }} numberOfLines={1}>
          {face.name}
        </T>

        <T v="label" style={{ marginTop: 16 }}>
          PnL this week
        </T>
        <T v="hero" adjustsFontSizeToFit numberOfLines={1} style={{ color: tone(face.pnlUsd), fontSize: 80, lineHeight: 88 }}>
          {money(face.pnlUsd)}
        </T>
        <T style={{ fontFamily: F.semibold, fontSize: 15, color: tone(face.pnlUsd) }}>
          {up ? 'Up' : 'Down'} {pct(face.roiBps).replace(/^[+−]/, '')} on what was traded
        </T>

        <View style={{ flexDirection: 'row', marginTop: 18, borderTopWidth: 3, borderTopColor: C.ink, paddingTop: 10, gap: 12 }}>
          <Field label="Position" value={`${face.rank}/${face.of}`} />
          <Field label="Trades" value={String(face.trades)} />
          <Field label="Best token" value={face.best ?? '—'} />
        </View>
      </View>

      <View style={{ height: 24, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: -13, width: 24, height: 24, borderRadius: 12, backgroundColor: C.paper, borderWidth: 2, borderColor: C.ink }} />
        <View style={{ position: 'absolute', right: -13, width: 24, height: 24, borderRadius: 12, backgroundColor: C.paper, borderWidth: 2, borderColor: C.ink }} />
        {notches.map((x) => (
          <View key={x} style={{ position: 'absolute', left: x, width: 7, height: 2, backgroundColor: C.faint }} />
        ))}
      </View>

      <View style={{ padding: 20, paddingTop: 12, gap: 6 }}>
        <T v="label">Proof on Solana · sha256 of every trade</T>
        <T v="mono" numberOfLines={2} style={{ color: C.ink, lineHeight: 18 }}>
          {face.hash}
        </T>
        <T v="mono" style={{ marginTop: 6 }}>
          Data by CoinGecko API
        </T>
      </View>

      <Canvas style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
        <Circle c={glare} r={width * 0.7}>
          <RadialGradient c={glare} r={width * 0.7} colors={['#FFFFFF24', '#FFFFFF00']} />
        </Circle>
      </Canvas>
    </Animated.View>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="label">{label}</T>
      <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.display, fontSize: 28, lineHeight: 34 }}>
        {value}
      </T>
    </View>
  )
}
