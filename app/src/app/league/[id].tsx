import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Share, useWindowDimensions, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Podium } from '../../components/podium'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Avatar } from '../../components/ui/avatar'
import { Button, Card, Pill, Press, T } from '../../components/ui/base'
import { SITE } from '../../constants/config'
import { C, F, tone } from '../../constants/theme'
import { useLeague, useMe } from '../../lib/api'
import { displayName, money, pct, timeLeft } from '../../lib/format'
import { useClaim, useJoinLeague } from '../../lib/program'

export default function LeagueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { account } = useSeekerWallet()
  const q = useLeague(id)
  const me = useMe(account?.address)
  const join = useJoinLeague()
  const claim = useClaim()
  const [showInvite, setShowInvite] = useState(false)

  const league = q.data?.league
  const board = q.data?.board ?? []
  const mine = board.find((r) => r.wallet === account?.address)
  const place = league ? league.winners.indexOf(account?.address ?? '') : -1
  const canClaim = league?.settled && place >= 0 && !league.claimed[place] && league.payouts[place] !== '0'
  const inviteUrl = `${SITE}/l/${id}`
  const canJoin = league && !mine && !league.settled && (!league.requiresSeeker || me.data?.seekerVerified)

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40, paddingHorizontal: 20, gap: 16 }}
    >
      <Press onPress={() => router.back()} haptic="none">
        <T v="label">← Back</T>
      </Press>

      {league ? (
        <>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <T v="title" style={{ fontSize: 32, flex: 1 }}>
                {league.name}
              </T>
              {!league.settled ? <Pill label="LIVE" color={C.up} /> : <Pill label="FINAL" color={C.gold} />}
            </View>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <T style={{ fontFamily: F.bold }}>{league.memberCount} in</T>
              {Number(league.prize) > 0 ? <T style={{ fontFamily: F.bold, color: C.gold }}>{Number(league.prize).toLocaleString()} SKR pot</T> : null}
              <T style={{ fontFamily: F.bold, color: C.dim }}>{league.settled ? 'Settled on-chain' : timeLeft(league.endsAt)}</T>
            </View>
          </View>

          {board.length ? (
            <Podium rows={board.slice(0, 3)} width={width - 40} onPress={(r) => router.push(`/receipt/${league.id}/${r.wallet}`)} />
          ) : (
            <Card>
              <T v="caption">Nobody has joined yet. First in sets the pace.</T>
            </Card>
          )}

          {canClaim ? (
            <Button label={`Claim ${(Number(league.payouts[place]) / 1e6).toLocaleString()} SKR`} busy={claim.isPending} onPress={() => claim.mutate(league)} />
          ) : null}
          {canJoin ? <Button label="Join this league" busy={join.isPending} onPress={() => join.mutate(league)} /> : null}
          {join.error || claim.error ? <T v="caption" style={{ color: C.down }}>{(join.error ?? claim.error)!.message}</T> : null}

          <View style={{ gap: 8 }}>
            {board.slice(3).map((r, i) => (
              <Animated.View key={r.wallet} entering={FadeInDown.delay(i * 40)}>
                <Press onPress={() => router.push(`/receipt/${league.id}/${r.wallet}`)}>
                  <Card
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      padding: 14,
                      borderColor: r.wallet === account?.address ? C.up : C.line,
                    }}
                  >
                    <T style={{ fontFamily: F.display, fontSize: 18, width: 34, color: C.dim }}>{r.rank}</T>
                    <Avatar wallet={r.wallet} name={r.name} size={38} />
                    <View style={{ flex: 1 }}>
                      <T numberOfLines={1} style={{ fontFamily: F.bold, fontSize: 15 }}>
                        {displayName(r.wallet, r.name)}
                      </T>
                      <T v="caption">
                        {r.trades} trades{r.best ? ` · best ${r.best.symbol}` : ''}
                      </T>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T style={{ fontFamily: F.display, fontSize: 17, color: tone(r.pnlUsd) }}>{money(r.pnlUsd)}</T>
                      <T v="mono">{pct(r.roiBps)}</T>
                    </View>
                  </Card>
                </Press>
              </Animated.View>
            ))}
          </View>

          {mine ? (
            <Button kind="ghost" label="My receipt" onPress={() => router.push(`/receipt/${league.id}/${account!.address}`)} />
          ) : null}

          {league.kind === 'friends' && !league.settled ? (
            <Card style={{ alignItems: 'center', gap: 14 }}>
              <T style={{ fontFamily: F.display, fontSize: 20 }}>Bring your friends</T>
              {showInvite ? (
                <View style={{ padding: 14, backgroundColor: C.text, borderRadius: 20 }}>
                  <QRCode value={`flexd://league/${id}`} size={200} backgroundColor={C.text} color={C.ink} />
                </View>
              ) : null}
              <T v="caption" style={{ textAlign: 'center' }}>
                They scan this with Flexd, or open the link. No Seeker needed for friends leagues.
              </T>
              <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
                <Button label={showInvite ? 'Hide code' : 'Show code'} kind="ghost" style={{ flex: 1 }} onPress={() => setShowInvite(!showInvite)} />
                <Button
                  label="Send link"
                  style={{ flex: 1 }}
                  onPress={() => void Share.share({ message: `Join my Flexd league "${league.name}" and prove you trade better: ${inviteUrl}` })}
                />
              </View>
            </Card>
          ) : null}
        </>
      ) : (
        <T v="caption">{q.error ? q.error.message : 'Loading league from Solana…'}</T>
      )}
    </ScrollView>
  )
}
