import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useEffect } from 'react'
import { useWindowDimensions, View } from 'react-native'
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../components/seeker-wallet-provider'
import { Button, T } from '../components/ui/base'
import { C, F, R } from '../constants/theme'

const FAKE = [
  { name: 'trenchlord.sol', pnl: '+$4,812.20', roi: '+38.4%', color: C.up },
  { name: '9xQe…aR2p', pnl: '−$1,203.77', roi: '−12.1%', color: C.down },
  { name: 'gm.sol', pnl: '+$911.05', roi: '+7.9%', color: C.up },
]

function MiniCard({ i, width }: { i: number; width: number }) {
  const angle = [-9, 7, -2][i]
  const shift = [-0.18, 0.2, 0][i] * width
  const lift = useSharedValue(60)
  const float = useSharedValue(0)
  useEffect(() => {
    lift.value = withDelay(150 * i, withSpring(0, { damping: 12 }))
    float.value = withRepeat(
      withSequence(withTiming(-6, { duration: 1800 + i * 300, easing: Easing.inOut(Easing.sin) }), withTiming(6, { duration: 1800 + i * 300, easing: Easing.inOut(Easing.sin) })),
      -1,
      true,
    )
  }, [i, lift, float])
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: shift }, { translateY: lift.value + float.value }, { rotate: `${angle}deg` }],
  }))
  const c = FAKE[i]
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: width * 0.62,
          padding: 18,
          borderRadius: R.lg,
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          gap: 6,
        },
        style,
      ]}
    >
      <T v="label">{c.name}</T>
      <T style={{ fontFamily: F.display, fontSize: 30, letterSpacing: -1, color: c.color }}>{c.pnl}</T>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T style={{ fontFamily: F.bold, color: c.color }}>{c.roi}</T>
        <T v="mono">✓ on-chain</T>
      </View>
    </Animated.View>
  )
}

export default function Welcome() {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { connect, account } = useSeekerWallet()
  const connecting = useMutation({ mutationFn: connect, onSuccess: () => router.replace('/home') })

  useEffect(() => {
    if (account) router.replace('/home')
  }, [account])

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
      <T style={{ fontFamily: F.display, fontSize: 22, letterSpacing: -0.5 }}>FLEXD</T>

      <View style={{ height: 300, alignItems: 'center', justifyContent: 'center', marginTop: 16 }}>
        {[1, 0, 2].map((i) => (
          <MiniCard key={i} i={i} width={width} />
        ))}
      </View>

      <Animated.View entering={FadeInDown.delay(300).springify()} style={{ gap: 14, marginTop: 'auto' }}>
        <T style={{ fontFamily: F.display, fontSize: 52, lineHeight: 52, letterSpacing: -2.5 }}>
          Proof,{'\n'}not <T style={{ fontFamily: F.display, fontSize: 52, color: C.up }}>screenshots.</T>
        </T>
        <T v="caption" style={{ fontSize: 16, lineHeight: 23, color: C.dim }}>
          Weekly trading leagues for Seeker owners. Your rank comes from your real Solana trades, scored with CoinGecko data and
          posted on-chain. One phone, one player.
        </T>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(450).springify()} style={{ gap: 12, marginTop: 28 }}>
        <SeekerConnectButton
          theme="dark"
          enabled={!connecting.isPending}
          onPress={() => connecting.mutate()}
          style={{ height: 56, width: width - 48 }}
        />
        <Button kind="ghost" label="Use another wallet" busy={connecting.isPending} onPress={() => connecting.mutate()} />
        {connecting.error ? (
          <T v="caption" style={{ color: C.down, textAlign: 'center' }}>
            {connecting.error.message}
          </T>
        ) : null}
      </Animated.View>
    </View>
  )
}
