import { Canvas, Group, Line, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia'
import { useEffect } from 'react'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated'
import { walletHues } from '../lib/format'

// Drawn in a 100 x 140 box.
const ENVELOPE = 'M50 98 C30 86 8 66 8 42 C8 19 27 2 50 2 C73 2 92 19 92 42 C92 66 70 86 50 98 Z'
const GORE = 'M50 98 C41 82 33 62 33 42 C33 20 41 5 50 2 C59 5 67 20 67 42 C67 62 59 82 50 98 Z'

/** A hot-air balloon whose colors come from the wallet address, so everyone has their own. */
export function BalloonArt({ wallet, size, me }: { wallet: string; size: number; me?: boolean }) {
  const [a, b] = walletHues(wallet)
  const k = size / 100
  const h = size * 1.4
  const c1 = me ? '#F4A62A' : `hsl(${a}, 78%, 60%)`
  const c2 = me ? '#D9601E' : `hsl(${b}, 70%, 42%)`
  return (
    <Canvas style={{ width: size, height: h }}>
      <Group transform={[{ scale: k }]}>
        <Path path={ENVELOPE}>
          <LinearGradient start={vec(10, 0)} end={vec(90, 100)} colors={[c1, c2]} />
        </Path>
        <Path path={GORE} color="#FFFFFF" opacity={me ? 0.35 : 0.22} />
        <Line p1={vec(38, 94)} p2={vec(43, 121)} color="#5B4636" strokeWidth={1.6} />
        <Line p1={vec(62, 94)} p2={vec(57, 121)} color="#5B4636" strokeWidth={1.6} />
        <RoundedRect x={40} y={119} width={20} height={15} r={3} color="#8A5A34" />
        <RoundedRect x={40} y={119} width={20} height={4} r={2} color="#6B4226" />
      </Group>
    </Canvas>
  )
}

/** The same balloon, gently bobbing. */
export function Balloon({ wallet, size, me, delay = 0 }: { wallet: string; size: number; me?: boolean; delay?: number }) {
  const bob = useSharedValue(0)
  useEffect(() => {
    bob.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-5, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
          withTiming(5, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    )
  }, [bob, delay])
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }))
  return (
    <Animated.View style={style}>
      <BalloonArt wallet={wallet} size={size} me={me} />
    </Animated.View>
  )
}
