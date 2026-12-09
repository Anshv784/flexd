import { openURL } from 'expo-linking'
import { router } from 'expo-router'
import { ScrollView, Switch, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Avatar } from '../../components/ui/avatar'
import { Button, Card, Divider, Pill, Press, T } from '../../components/ui/base'
import { explorer } from '../../constants/config'
import { C, F } from '../../constants/theme'
import { useMe } from '../../lib/api'
import { useAlertsSetting } from '../../lib/background'
import { displayName } from '../../lib/format'
import { useVerifySeeker } from '../../lib/program'

export default function MeScreen() {
  const insets = useSafeAreaInsets()
  const { account, disconnect } = useSeekerWallet()
  const me = useMe(account?.address)
  const verify = useVerifySeeker()
  const [alerts, setAlerts] = useAlertsSetting()
  const wallet = account?.address ?? ''

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120, paddingHorizontal: 20, gap: 16 }}
    >
      <View style={{ alignItems: 'center', gap: 12, marginTop: 12 }}>
        <Avatar wallet={wallet} name={me.data?.name} size={96} />
        <T v="title">{displayName(wallet, me.data?.name)}</T>
        {me.data?.seekerVerified ? <Pill label="VERIFIED SEEKER OWNER" color={C.up} /> : <Pill label="NOT VERIFIED" color={C.dim} />}
      </View>

      <Card style={{ gap: 4 }}>
        <T v="label">Wallet</T>
        <Press onPress={() => void openURL(`https://solscan.io/account/${wallet}`)} haptic="none">
          <T v="mono" style={{ color: C.text }}>
            {wallet}
          </T>
        </Press>
        {me.data?.sgtMint ? (
          <>
            <Divider />
            <T v="label">Seeker Genesis Token</T>
            <Press onPress={() => void openURL(`https://solscan.io/token/${me.data!.sgtMint}`)} haptic="none">
              <T v="mono" style={{ color: C.text }}>
                {me.data.sgtMint}
              </T>
            </Press>
          </>
        ) : null}
      </Card>

      {me.data && !me.data.seekerVerified ? (
        <Button label="Verify my Seeker" busy={verify.isPending} onPress={() => verify.mutate()} />
      ) : null}
      {verify.error ? <T v="caption" style={{ color: C.down }}>{verify.error.message}</T> : null}

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T style={{ fontFamily: F.display, fontSize: 17 }}>Rank alerts</T>
          <T v="caption">A notification when someone passes you, and the home-screen widget stays fresh.</T>
        </View>
        <Switch value={alerts} onValueChange={setAlerts} trackColor={{ true: C.up, false: C.line }} thumbColor={C.text} />
      </Card>

      <Card style={{ gap: 10 }}>
        <T style={{ fontFamily: F.display, fontSize: 17 }}>How scoring works</T>
        <T v="caption">
          When you join, Flexd snapshots your realized and unrealized PnL from CoinGecko's on-chain wallet data. Your score is the change since
          then. The scorer posts it to your league account on Solana with a hash of the trades behind it, so anyone can check it.
        </T>
        <Press onPress={() => void openURL(explorer('address/LRQRUiFDtahrufJ64aqh8DG52eX8WU4nQ5mTXhJ2rwt'))} haptic="none">
          <T v="mono" style={{ color: C.up }}>
            Flexd program on Solana ↗
          </T>
        </Press>
      </Card>

      <Button
        label="Disconnect"
        kind="ghost"
        onPress={async () => {
          await disconnect()
          router.replace('/welcome')
        }}
      />
      <T v="mono" style={{ textAlign: 'center', color: C.faint }}>
        Data by CoinGecko API · Leagues on Solana devnet
      </T>
    </ScrollView>
  )
}
