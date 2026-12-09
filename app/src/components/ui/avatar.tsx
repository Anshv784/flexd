import { Canvas, Circle, LinearGradient, vec } from '@shopify/react-native-skia'
import { View } from 'react-native'
import { C, F } from '../../constants/theme'
import { walletHues } from '../../lib/format'
import { T } from './base'

/** A round badge in the same colors as the wallet's balloon, with initials. */
export function Avatar({ wallet, name, size = 44, me }: { wallet: string; name?: string | null; size?: number; me?: boolean }) {
  const [a, b] = walletHues(wallet)
  const label = (name ?? wallet).replace(/\.sol$/, '').slice(0, 2).toUpperCase()
  const r = size / 2
  return (
    <View style={{ width: size, height: size }}>
      <Canvas style={{ width: size, height: size }}>
        <Circle cx={r} cy={r} r={r}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(size, size)}
            colors={me ? ['#F4A62A', '#D9601E'] : [`hsl(${a}, 78%, 60%)`, `hsl(${b}, 70%, 42%)`]}
          />
        </Circle>
      </Canvas>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontFamily: F.bold, fontSize: size * 0.36, color: C.white }}>{label}</T>
      </View>
    </View>
  )
}
