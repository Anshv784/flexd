import { Canvas, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia'
import { View } from 'react-native'
import { C, F } from '../../constants/theme'
import { walletHues } from '../../lib/format'
import { T } from './base'

/** A picture tile per wallet: a two-tone gradient seeded by the address, with initials. */
export function Avatar({ wallet, name, size = 44 }: { wallet: string; name?: string | null; size?: number }) {
  const [a, b] = walletHues(wallet)
  const label = (name ?? wallet).replace(/\.sol$/, '').slice(0, 2).toUpperCase()
  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <RoundedRect x={0} y={0} width={size} height={size} r={size * 0.32}>
          <LinearGradient start={vec(0, 0)} end={vec(size, size)} colors={[`hsl(${a}, 85%, 62%)`, `hsl(${b}, 80%, 38%)`]} />
        </RoundedRect>
      </Canvas>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontFamily: F.display, fontSize: size * 0.36, color: C.ink, opacity: 0.85 }}>{label}</T>
      </View>
    </View>
  )
}
