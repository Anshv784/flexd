import { openURL } from 'expo-linking'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { ScrollView, Switch, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Avatar } from '../../components/ui/avatar'
import { Button, Divider, friendlyError, Press, StatusScrim, T, WalletWait } from '../../components/ui/base'
import { explorer } from '../../constants/config'
import { C, F, RULE } from '../../constants/theme'
import { useMe } from '../../lib/api'
import { useAlertsSetting } from '../../lib/background'
import { displayName, short } from '../../lib/format'
import { useVerifySeeker } from '../../lib/program'

export default function MeScreen() {
  const insets = useSafeAreaInsets()
  const { account, disconnect } = useSeekerWallet()
  const me = useMe(account?.address)
  const verify = useVerifySeeker()
  const [alerts, setAlerts] = useAlertsSetting()
  const wallet = account?.address ?? ''

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: 40, paddingHorizontal: 20, gap: 16 }}>
        <T style={{ fontFamily: F.display, fontSize: 32, lineHeight: 40 }}>FLEXD</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 }}>
            <Avatar wallet={wallet} name={me.data?.name} size={64} me />
            <View style={{ flex: 1, gap: 2 }}>
              <T v="label" style={{ color: me.data?.seekerVerified ? C.up : C.red }}>
                {me.data?.seekerVerified ? 'Verified Seeker player' : 'Not verified yet'}
              </T>
              <T v="display" numberOfLines={1} adjustsFontSizeToFit>
                {displayName(wallet, me.data?.name)}
              </T>
            </View>
          </View>

          {me.data && !me.data.seekerVerified ? <Button kind="red" label="Verify my Seeker" busy={verify.isPending} onPress={() => verify.mutate()} /> : null}
          {verify.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(verify.error.message)}</T> : null}

          <View style={RULE}>
            <Row label="Wallet" value={short(wallet)} onPress={() => void openURL(`https://solscan.io/account/${wallet}`)} />
            {me.data?.sgtMint ? (
              <>
                <Divider style={{ marginVertical: 4 }} />
                <Row label="Seeker Genesis Token" value={short(me.data.sgtMint)} onPress={() => void openURL(`https://solscan.io/token/${me.data!.sgtMint}`)} />
              </>
            ) : null}
          </View>

          <View style={[RULE, { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14 }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="strong" style={{ fontSize: 17 }}>
                Rank alerts
              </T>
              <T v="caption" style={{ fontSize: 14 }}>
                Hear when someone passes you. Keeps the home-screen widget fresh too.
              </T>
            </View>
            <Switch
              value={alerts}
              onValueChange={setAlerts}
              trackColor={{ true: C.red, false: '#CFC8BA' }}
              thumbColor={C.white}
              style={{ transform: [{ scale: 1.15 }] }}
              accessibilityLabel="Rank alerts"
            />
          </View>

          <View style={[RULE, { gap: 8, paddingTop: 14 }]}>
            <T v="title">How the score works</T>
            <T v="caption" style={{ fontSize: 14 }}>
              When you join, Flexd notes your realized and unrealized PnL from CoinGecko's on-chain wallet data. Your score is how much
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
          </View>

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
      </ScrollView>
      <StatusScrim />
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
