import { openURL } from 'expo-linking'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Share, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HoloReceipt } from '../../../components/holo-receipt'
import { useSeekerWallet } from '../../../components/seeker-wallet-provider'
import { Button, Card, Press, T } from '../../../components/ui/base'
import { explorer, solscanTx } from '../../../constants/config'
import { C, F } from '../../../constants/theme'
import { useReceipt } from '../../../lib/api'
import { money } from '../../../lib/format'

export default function ReceiptScreen() {
  const { league, wallet } = useLocalSearchParams<{ league: string; wallet: string }>()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { account } = useSeekerWallet()
  const q = useReceipt(league, wallet)
  const [showTrades, setShowTrades] = useState(false)
  const r = q.data
  const isMine = account?.address === wallet

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40, paddingHorizontal: 20, gap: 18, alignItems: 'center' }}
    >
      <View style={{ alignSelf: 'stretch', flexDirection: 'row' }}>
        <Press onPress={() => router.back()} haptic="none">
          <T v="label">Close</T>
        </Press>
        <View style={{ flex: 1 }} />
        <T v="label">Tilt your phone</T>
      </View>

      {r ? (
        <>
          <Animated.View entering={FadeIn.duration(500)}>
            <HoloReceipt
              width={width - 40}
              face={{
                name: r.name,
                league: r.league.name,
                pnlUsd: r.pnlUsd,
                roiBps: r.roiBps,
                rank: r.rank,
                of: r.of,
                trades: r.trades,
                best: r.snapshot?.best?.symbol ?? null,
                hash: r.dataHash,
                seeker: r.seeker,
              }}
            />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(200).springify()} style={{ alignSelf: 'stretch', gap: 12 }}>
            <Button
              label={isMine ? 'Share my receipt' : 'Share this receipt'}
              onPress={() =>
                void Share.share({
                  message: `${r.name} is ${money(r.pnlUsd)} in ${r.league.name} on Flexd. Proof, not screenshots: ${r.blinkUrl}`,
                })
              }
            />
            <Button kind="ghost" label="Check it on Solana" onPress={() => void openURL(explorer(`address/${r.member}`))} />

            <Card style={{ gap: 10 }}>
              <T v="label">What the proof covers</T>
              <T v="caption">
                The scorer hashed the {r.txHashes.length} trades behind this score and wrote that hash to the league account on Solana. Anyone can
                rebuild it from the transactions below.
              </T>
              <T v="mono" selectable style={{ color: C.text }}>
                sha256 {r.dataHash}
              </T>
              {r.txHashes.length ? (
                <Press onPress={() => setShowTrades(!showTrades)} haptic="none">
                  <T style={{ fontFamily: F.bold, color: C.up }}>{showTrades ? 'Hide trades' : `Show ${r.txHashes.length} trades`}</T>
                </Press>
              ) : null}
              {showTrades
                ? r.txHashes.slice(0, 60).map((h) => (
                    <Press key={h} onPress={() => void openURL(solscanTx(h))} haptic="none">
                      <T v="mono" numberOfLines={1}>
                        {h}
                      </T>
                    </Press>
                  ))
                : null}
            </Card>
          </Animated.View>
        </>
      ) : (
        <T v="caption">{q.error ? q.error.message : 'Loading receipt…'}</T>
      )}
    </ScrollView>
  )
}
