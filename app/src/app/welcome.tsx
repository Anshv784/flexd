import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../components/seeker-wallet-provider'
import { Button, friendlyError, T } from '../components/ui/base'
import { C, F, RULE } from '../constants/theme'

// Illustration only: what a week's table looks like.
const SAMPLE = [
  { rank: 1, name: 'trenchlord.sol', pnl: '+$4,812', up: true },
  { rank: 2, name: 'gm.sol', pnl: '+$2,911', up: true },
  { rank: 3, name: 'paperhands.sol', pnl: '−$1,204', up: false },
]

export default function Welcome() {
  const insets = useSafeAreaInsets()
  const { connect, account } = useSeekerWallet()
  const connecting = useMutation({ mutationFn: connect, onSuccess: () => router.replace('/home') })

  useEffect(() => {
    if (account) router.replace('/home')
  }, [account])

  return (
    <View style={{ flex: 1, backgroundColor: C.paper, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16, paddingHorizontal: 22 }}>
      <StatusBar style="dark" />
      <Animated.View entering={FadeIn.duration(400)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T style={{ fontFamily: F.display, fontSize: 34, lineHeight: 42, color: C.ink }}>FLEXD</T>
        <View style={{ borderWidth: 1.5, borderColor: C.ink, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 }}>
          <T v="label" style={{ color: C.ink }}>Seeker league</T>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).duration(500)} style={{ marginTop: 36 }}>
        <T v="label" style={{ color: C.red }}>Weekly · real PnL · on-chain</T>
        <T style={{ fontFamily: F.display, fontSize: 84, lineHeight: 84, color: C.ink, marginTop: 8 }} adjustsFontSizeToFit numberOfLines={4}>
          PROOF,{'\n'}NOT{'\n'}SCREEN-{'\n'}SHOTS.
        </T>
        <T style={{ fontFamily: F.sans, fontSize: 17, lineHeight: 25, color: '#33312C', marginTop: 16 }}>
          Weekly trading leagues for Seeker owners. Your real Solana PnL, scored with CoinGecko data and written on-chain.
        </T>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(260).duration(500)} style={[{ marginTop: 22 }, RULE]}>
        {SAMPLE.map((r) => (
          <View key={r.rank} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <T style={{ fontFamily: F.display, fontSize: 22, width: 34 }}>{r.rank}</T>
            <T style={{ fontFamily: F.semibold, fontSize: 15, flex: 1 }}>{r.name}</T>
            <T style={{ fontFamily: F.monoBold, fontSize: 14, color: r.up ? C.up : C.down }}>{r.pnl}</T>
          </View>
        ))}
      </Animated.View>

      <View style={{ flex: 1, minHeight: 16 }} />
      <Button kind="red" label="Connect with Seeker" busy={connecting.isPending} onPress={() => connecting.mutate()} />
      <T v="caption" style={{ textAlign: 'center', marginTop: 10, fontSize: 13 }}>
        {connecting.error ? friendlyError(connecting.error.message) : 'Seeker Connect or any Mobile Wallet Adapter wallet'}
      </T>
    </View>
  )
}
