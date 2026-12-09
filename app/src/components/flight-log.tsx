import { Canvas, Circle, RadialGradient, vec } from '@shopify/react-native-skia'
import { DeviceMotion } from 'expo-sensors'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated'
import { C, F, R, shadow, tone } from '../constants/theme'
import { money, pct } from '../lib/format'
import type { SkyLook } from '../lib/sky'
import { BalloonArt } from './balloon'
import { Hills } from './sky-board'
import { Sky } from './sky'
import { T } from './ui/base'

export interface LogFace {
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
 * The receipt as a flight log: a ticket with a tear line and a proof stub.
 * It tilts with the phone (motion sensor only, so it never fights the scroll).
 */
export function FlightLog({ face, width, look, mine }: { face: LogFace; width: number; look: SkyLook; mine?: boolean }) {
  const rx = useSharedValue(0)
  const ry = useSharedValue(0)
  const band = 136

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
    <Animated.View style={[{ width, borderRadius: R.xl, backgroundColor: C.card }, shadow, tilt]}>
      <View style={{ height: band, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, overflow: 'hidden', padding: 20 }}>
        <Sky look={look} width={width} height={band} clouds={2} sun={false} />
        <Hills width={width} height={band} top={band - 34} night={look.night} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T style={{ fontFamily: F.bold, fontSize: 12, letterSpacing: 2, color: look.ink, opacity: 0.85 }}>FLEXD · FLIGHT LOG</T>
            <T style={{ fontFamily: F.serifItalic, fontSize: 30, color: look.ink }} numberOfLines={1}>
              {face.league}
            </T>
            <T style={{ fontFamily: F.medium, fontSize: 13, color: look.ink, opacity: 0.85 }}>{face.when}</T>
          </View>
          <BalloonArt wallet={face.wallet} size={54} me={mine} />
        </View>
      </View>

      <View style={{ padding: 22, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T v="label">Pilot</T>
          {face.seeker ? (
            <View style={{ paddingHorizontal: 8, height: 22, borderRadius: 11, justifyContent: 'center', backgroundColor: C.sunSoft }}>
              <T style={{ fontFamily: F.bold, fontSize: 11, color: '#9A5B00' }}>Verified Seeker</T>
            </View>
          ) : null}
        </View>
        <T v="strong" style={{ fontSize: 20 }} numberOfLines={1}>
          {face.name}
        </T>

        <T v="label" style={{ marginTop: 18 }}>
          Altitude this week
        </T>
        <T v="hero" adjustsFontSizeToFit numberOfLines={1} style={{ color: tone(face.pnlUsd) }}>
          {money(face.pnlUsd)}
        </T>
        <T v="strong" style={{ color: tone(face.pnlUsd) }}>
          {up ? 'Climbed' : 'Dropped'} {pct(face.roiBps).replace(/^[+−]/, '')} on what was traded
        </T>

        <View style={{ flexDirection: 'row', marginTop: 20, gap: 12 }}>
          <Field label="Position" value={`#${face.rank} of ${face.of}`} />
          <Field label="Trades" value={String(face.trades)} />
          <Field label="Best token" value={face.best ?? '—'} />
        </View>
      </View>

      <View style={{ height: 24, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: C.paper }} />
        <View style={{ position: 'absolute', right: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: C.paper }} />
        <View style={{ flexDirection: 'row' }}>
          {notches.map((x) => (
            <View key={x} style={{ position: 'absolute', left: x, width: 7, height: 2, borderRadius: 1, backgroundColor: C.line }} />
          ))}
        </View>
      </View>

      <View style={{ padding: 22, paddingTop: 14, gap: 6 }}>
        <T v="label">Proof on Solana · sha256 of every trade</T>
        <T v="mono" numberOfLines={2} style={{ color: C.ink, lineHeight: 18 }}>
          {face.hash}
        </T>
        <T v="mono" style={{ marginTop: 6 }}>
          Data by CoinGecko API
        </T>
      </View>

      <Canvas style={{ position: 'absolute', inset: 0, borderRadius: R.xl }} pointerEvents="none">
        <Circle c={glare} r={width * 0.7}>
          <RadialGradient c={glare} r={width * 0.7} colors={['#FFFFFF2E', '#FFFFFF00']} />
        </Circle>
      </Canvas>
    </Animated.View>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="label">{label}</T>
      <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 30 }}>
        {value}
      </T>
    </View>
  )
}
