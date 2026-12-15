import { View } from 'react-native'
import { C, F } from '../../constants/theme'
import { walletHues } from '../../lib/format'
import { T } from './base'

/** A square badge with initials, its color taken from the wallet address. */
export function Avatar({ wallet, name, size = 44, me }: { wallet: string; name?: string | null; size?: number; me?: boolean }) {
  const [a] = walletHues(wallet)
  const label = (name ?? wallet).replace(/\.(sol|skr)$/, '').slice(0, 2).toUpperCase()
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 4,
        backgroundColor: me ? C.red : `hsl(${a}, 45%, 38%)`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T style={{ fontFamily: F.display, fontSize: size * 0.42, lineHeight: size * 0.52, color: C.white }}>{label}</T>
    </View>
  )
}
