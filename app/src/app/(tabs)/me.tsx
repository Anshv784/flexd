import { openURL } from 'expo-linking'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useMemo } from 'react'
import { Switch, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Balloon } from '../../components/balloon'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Hills } from '../../components/sky-board'
import { Sky } from '../../components/sky'
import { Button, Card, Divider, friendlyError, Press, StatusScrim, T, useScrim, WalletWait } from '../../components/ui/base'
import { explorer } from '../../constants/config'
import { C, F, R } from '../../constants/theme'
import { useMe } from '../../lib/api'
import { useAlertsSetting } from '../../lib/background'
import { displayName, short } from '../../lib/format'
import { useVerifySeeker } from '../../lib/program'
import { skyAt, weekT } from '../../lib/sky'

export default function MeScreen() {
  const insets = useSafeAreaInsets()
  const scrim = useScrim(230)
  const { width } = useWindowDimensions()
  const { account, disconnect } = useSeekerWallet()
  const me = useMe(account?.address)
  const verify = useVerifySeeker()
  const [alerts, setAlerts] = useAlertsSetting()
  const wallet = account?.address ?? ''
  const look = useMemo(() => skyAt(weekT()), [])
  const skyH = 230 + insets.top

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style={look.ink === '#FFFFFF' ? 'light' : 'dark'} />
      <Animated.ScrollView
        onScroll={scrim.onScroll}
        scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}>
        <View style={{ height: skyH, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 46 }}>
          <Sky look={look} width={width} height={skyH} clouds={1} sun={false} />
          <Hills width={width} height={skyH} top={skyH - 60} night={look.night} />
          <Balloon wallet="me" size={76} me />
        </View>

        <View style={{ marginTop: -28, backgroundColor: C.paper, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 20, gap: 14 }}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <T v="display" numberOfLines={1} adjustsFontSizeToFit>
              {displayName(wallet, me.data?.name)}
            </T>
            <T v="strong" style={{ color: me.data?.seekerVerified ? C.up : C.dim }}>
              {me.data?.seekerVerified ? 'Verified Seeker pilot' : 'Not verified yet'}
            </T>
          </View>

          {me.data && !me.data.seekerVerified ? <Button kind="sun" label="Verify my Seeker" busy={verify.isPending} onPress={() => verify.mutate()} /> : null}
          {verify.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(verify.error.message)}</T> : null}

          <Card style={{ gap: 2 }}>
            <Row label="Wallet" value={short(wallet)} onPress={() => void openURL(`https://solscan.io/account/${wallet}`)} />
            {me.data?.sgtMint ? (
              <>
                <Divider style={{ marginVertical: 4 }} />
                <Row label="Seeker Genesis Token" value={short(me.data.sgtMint)} onPress={() => void openURL(`https://solscan.io/token/${me.data!.sgtMint}`)} />
              </>
            ) : null}
          </Card>

          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="strong" style={{ fontSize: 17 }}>
                Rank alerts
              </T>
              <T v="caption" style={{ fontSize: 14 }}>
                Hear when someone flies past you. Keeps the home-screen widget fresh too.
              </T>
            </View>
            <Switch
              value={alerts}
              onValueChange={setAlerts}
              trackColor={{ true: C.ink, false: '#CFC8BA' }}
              thumbColor={C.white}
              style={{ transform: [{ scale: 1.15 }] }}
              accessibilityLabel="Rank alerts"
            />
          </Card>

          <Card style={{ gap: 8 }}>
            <T v="strong" style={{ fontSize: 17 }}>
              How altitude is scored
            </T>
            <T v="caption" style={{ fontSize: 14 }}>
              When you join, Flexd notes your realized and unrealized PnL from CoinGecko's on-chain wallet data. Your altitude is how much
              that has changed since. Every few minutes the scorer writes it to your league account on Solana, with a hash of the trades behind
              it.
            </T>
            <Press
              onPress={() => void openURL(explorer('address/LRQRUiFDtahrufJ64aqh8DG52eX8WU4nQ5mTXhJ2rwt'))}
              haptic="none"
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <T v="strong" style={{ fontSize: 15 }}>
                The Flexd program on Solana ›
              </T>
            </Press>
          </Card>

          <Button
            kind="ghost"
            label="Disconnect wallet"
            onPress={async () => {
              await disconnect()
              router.replace('/welcome')
            }}
          />
          <T v="mono" style={{ textAlign: 'center' }}>
            Data by CoinGecko API · Leagues on Solana devnet
          </T>
        </View>
      </Animated.ScrollView>
      <StatusScrim style={scrim.style} />
      <WalletWait visible={verify.isPending} what="Sign the message to prove this wallet is yours" />
    </View>
  )
}

function Row({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} haptic="none" label={label} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center' }}>
      <T v="caption" style={{ flex: 1, color: C.dim }}>
        {label}
      </T>
      <T style={{ fontFamily: F.mono, fontSize: 14, color: C.ink }}>{value}</T>
      <T style={{ fontSize: 22, color: C.faint, marginLeft: 8 }}>›</T>
    </Press>
  )
}
