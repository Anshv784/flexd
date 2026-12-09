import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useMemo } from 'react'
import { useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Balloon } from '../components/balloon'
import { useSeekerWallet } from '../components/seeker-wallet-provider'
import { Hills } from '../components/sky-board'
import { Sky } from '../components/sky'
import { Button, friendlyError, T } from '../components/ui/base'
import { C, F, R } from '../constants/theme'
import { skyAt, weekT } from '../lib/sky'

// Illustration only: three balloons at different altitudes.
const FLOATERS = [
  { seed: 'trenchlord', name: 'trenchlord.sol', pnl: '+$4.8K', x: 0.58, y: 0.16, size: 64, up: true },
  { seed: 'gm-sol-x', name: 'gm.sol', pnl: '+$911', x: 0.12, y: 0.38, size: 46, up: true },
  { seed: 'paperhand', name: 'paperhands.sol', pnl: '−$1.2K', x: 0.66, y: 0.66, size: 36, up: false },
]

export default function Welcome() {
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const { connect, account } = useSeekerWallet()
  const connecting = useMutation({ mutationFn: connect, onSuccess: () => router.replace('/home') })
  const look = useMemo(() => skyAt(weekT()), [])
  const skyH = height * 0.56

  useEffect(() => {
    if (account) router.replace('/home')
  }, [account])

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style={look.ink === '#FFFFFF' ? 'light' : 'dark'} />
      <View style={{ height: skyH + 40 }}>
        <Sky look={look} width={width} height={skyH + 40} clouds={3} />
        <Hills width={width} height={skyH + 40} top={skyH - 40} night={look.night} />
        <Animated.View entering={FadeIn.duration(600)} style={{ position: 'absolute', top: insets.top + 18, left: 24, right: 24, flexDirection: 'row', alignItems: 'center' }}>
          <T style={{ fontFamily: F.serifItalic, fontSize: 36, color: look.ink }}>flexd</T>
          <View style={{ flex: 1 }} />
          <T style={{ fontFamily: F.semibold, fontSize: 13, color: look.ink, opacity: 0.85 }}>{look.label} in the league</T>
        </Animated.View>
        {FLOATERS.map((f, i) => (
          <Animated.View
            key={f.seed}
            entering={FadeInUp.delay(200 + i * 180).springify().damping(14)}
            style={{ position: 'absolute', left: f.x * width, top: insets.top + 70 + f.y * (skyH - 120), alignItems: 'center' }}
          >
            <Balloon wallet={f.seed} size={f.size} delay={i * 500} />
            <View style={{ marginTop: 2, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: '#FFFFFFE6', flexDirection: 'row', gap: 5 }}>
              <T style={{ fontFamily: F.semibold, fontSize: 11, color: C.dim }}>{f.name}</T>
              <T style={{ fontFamily: F.bold, fontSize: 11, color: f.up ? C.up : C.down }}>{f.pnl}</T>
            </View>
          </Animated.View>
        ))}
      </View>

      <Animated.View
        entering={FadeInUp.delay(350).springify().damping(16)}
        style={{
          flex: 1,
          marginTop: -40,
          backgroundColor: C.paper,
          borderTopLeftRadius: R.xl,
          borderTopRightRadius: R.xl,
          paddingHorizontal: 24,
          paddingTop: 28,
          paddingBottom: insets.bottom + 20,
        }}
      >
        <T v="display">
          Proof, <T v="display" style={{ fontFamily: F.serifItalic }}>not</T> screenshots.
        </T>
        <T v="caption" style={{ marginTop: 10, fontSize: 16, lineHeight: 23 }}>
          Weekly trading leagues for Seeker owners. Your real Solana PnL sets how high you fly, scored with CoinGecko data and written
          on-chain.
        </T>
        <View style={{ flex: 1, minHeight: 16 }} />
        <Button label="Connect with Seeker" busy={connecting.isPending} onPress={() => connecting.mutate()} />
        <T v="caption" style={{ textAlign: 'center', marginTop: 10, fontSize: 13 }}>
          {connecting.error ? friendlyError(connecting.error.message) : 'Works with Seeker Connect and any Mobile Wallet Adapter wallet'}
        </T>
      </Animated.View>
    </View>
  )
}
