import { openURL } from 'expo-linking'
import { router, useLocalSearchParams } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { ScrollView, Share, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FlightLog } from '../../../components/flight-log'
import { useSeekerWallet } from '../../../components/seeker-wallet-provider'
import { BottomBar, Button, Card, ErrorState, IconButton, Press, Skeleton, StatusScrim, T } from '../../../components/ui/base'
import { explorer, solscanTx } from '../../../constants/config'
import { C } from '../../../constants/theme'
import { useReceipt } from '../../../lib/api'
import { money } from '../../../lib/format'
import { skyAt, weekT } from '../../../lib/sky'

export default function ReceiptScreen() {
  const { league, wallet } = useLocalSearchParams<{ league: string; wallet: string }>()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { account } = useSeekerWallet()
  const q = useReceipt(league, wallet)
  const [showTrades, setShowTrades] = useState(false)
  const r = q.data
  const isMine = account?.address === wallet
  const look = skyAt(r ? (r.league.settled ? 1 : weekT(r.league.startsAt, r.league.endsAt)) : 0.45)

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 170, paddingHorizontal: 20, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton glyph="×" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
          <View style={{ flex: 1 }}>
            <T v="title" style={{ fontSize: 26 }}>
              Flight log
            </T>
          </View>
          <T v="caption" style={{ fontSize: 13 }}>
            Tilt your phone
          </T>
        </View>

        {q.error ? <ErrorState message={q.error.message} onRetry={() => void q.refetch()} /> : null}
        {q.isLoading ? <Skeleton height={560} style={{ borderRadius: 32 }} /> : null}

        {r ? (
          <>
            <Animated.View entering={FadeIn.duration(450)}>
              <FlightLog
                width={width - 40}
                look={look}
                mine={isMine}
                face={{
                  wallet: r.wallet,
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
                  when: r.league.settled ? 'Final, settled on Solana' : `${look.label} · live`,
                }}
              />
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(200).springify().damping(16)}>
              <Card style={{ gap: 10 }}>
                <T v="strong" style={{ fontSize: 18 }}>
                  How anyone can check this
                </T>
                <T v="caption">
                  The scorer hashed the {r.txHashes.length} trades behind this number and wrote the hash to this pilot's league account on Solana.
                  Rebuild it from the transactions below and it matches, or it doesn't.
                </T>
                <Press onPress={() => void openURL(explorer(`address/${r.member}`))} haptic="none" style={{ minHeight: 44, justifyContent: 'center' }}>
                  <T v="strong" style={{ fontSize: 15 }}>
                    Open the league account on Solana ›
                  </T>
                </Press>
                {r.txHashes.length ? (
                  <Press onPress={() => setShowTrades(!showTrades)} haptic="none" style={{ minHeight: 44, justifyContent: 'center' }}>
                    <T v="strong" style={{ fontSize: 15 }}>
                      {showTrades ? 'Hide the trades' : `Show all ${r.txHashes.length} trades ›`}
                    </T>
                  </Press>
                ) : null}
                {showTrades
                  ? r.txHashes.slice(0, 60).map((h) => (
                      <Press key={h} onPress={() => void openURL(solscanTx(h))} haptic="none" style={{ minHeight: 40, justifyContent: 'center' }}>
                        <T v="mono" numberOfLines={1}>
                          {h}
                        </T>
                      </Press>
                    ))
                  : null}
              </Card>
            </Animated.View>
          </>
        ) : null}
      </ScrollView>
      <StatusScrim />

      {r ? (
        <BottomBar>
          <Button
            label={isMine ? 'Share my flight log' : 'Share this flight log'}
            onPress={() =>
              void Share.share({
                message: `${r.name} is ${money(r.pnlUsd)} in ${r.league.name} on Flexd. Proof, not screenshots: ${r.blinkUrl}`,
              })
            }
          />
        </BottomBar>
      ) : null}
    </View>
  )
}
