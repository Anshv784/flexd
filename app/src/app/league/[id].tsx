import { router, useLocalSearchParams } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useMemo, useState } from 'react'
import { RefreshControl, Share, useWindowDimensions, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { SkyBoard } from '../../components/sky-board'
import { Avatar } from '../../components/ui/avatar'
import { BottomBar, Button, Card, ErrorState, friendlyError, IconButton, Press, Skeleton, StatusScrim, T, useScrim, WalletWait } from '../../components/ui/base'
import { SITE } from '../../constants/config'
import { C, F, R, tone } from '../../constants/theme'
import { useLeague, useMe } from '../../lib/api'
import { compact, displayName, pct, timeLeft } from '../../lib/format'
import { useClaim, useJoinLeague } from '../../lib/program'
import { skyAt, weekT } from '../../lib/sky'

export default function LeagueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const scrim = useScrim(Math.min(560, height * 0.62))
  const { account } = useSeekerWallet()
  const q = useLeague(id)
  const me = useMe(account?.address)
  const join = useJoinLeague()
  const claim = useClaim()
  const [showCode, setShowCode] = useState(false)

  const league = q.data?.league
  const board = q.data?.board ?? []
  const look = useMemo(() => skyAt(league?.settled ? 1 : weekT(league?.startsAt, league?.endsAt)), [league?.settled, league?.startsAt, league?.endsAt])
  const mine = board.find((r) => r.wallet === account?.address)
  const place = league ? league.winners.indexOf(account?.address ?? '') : -1
  const canClaim = !!league?.settled && place >= 0 && !league.claimed[place] && league.payouts[place] !== '0'
  const canJoin = !!league && !mine && !league.settled && (!league.requiresSeeker || !!me.data?.seekerVerified)
  const needsSeeker = !!league && !mine && !league.settled && league.requiresSeeker && !me.data?.seekerVerified
  const inviteUrl = `${SITE}/l/${id}`
  const boardH = Math.min(560, height * 0.62)
  const hasBar = canClaim || canJoin || needsSeeker || !!mine

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style={look.ink === '#FFFFFF' ? 'light' : 'dark'} />
      <Animated.ScrollView
        onScroll={scrim.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: insets.bottom + (hasBar ? 120 : 40) }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} progressViewOffset={insets.top} />}
      >
        <View style={{ height: boardH + insets.top }}>
          {league ? (
            <SkyBoard
              rows={board}
              width={width}
              height={boardH + insets.top}
              look={look}
              me={account?.address}
              topInset={insets.top}
              onPress={(r) => router.push(`/receipt/${league.id}/${r.wallet}`)}
            />
          ) : (
            <View style={{ flex: 1, backgroundColor: look.mid }} />
          )}
          <View style={{ position: 'absolute', top: insets.top + 10, left: 16 }}>
            <IconButton glyph="‹" label="Back" onSky onPress={() => (router.canGoBack() ? router.back() : router.replace('/leagues'))} />
          </View>
        </View>

        <View style={{ marginTop: -28, backgroundColor: C.paper, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 20, gap: 14 }}>
          {q.error ? <ErrorState message={q.error.message} onRetry={() => void q.refetch()} /> : null}
          {q.isLoading ? <Skeleton height={120} /> : null}
          {league ? (
            <>
              <View style={{ gap: 4 }}>
                <T v="display">{league.name}</T>
                <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
                  <T v="strong">{league.memberCount} pilots</T>
                  {Number(league.prize) > 0 ? <T v="strong" style={{ color: C.gold }}>{Number(league.prize).toLocaleString()} SKR pot</T> : null}
                  <T v="strong" style={{ color: C.dim }}>
                    {league.settled ? 'Landed, results on Solana' : timeLeft(league.endsAt)}
                  </T>
                </View>
              </View>

              {board.length === 0 && !q.isLoading ? (
                <Card>
                  <T v="caption">The sky is empty. First to take off sets the pace.</T>
                </Card>
              ) : null}

              <View style={{ gap: 8 }}>
                {board.map((r, i) => {
                  const you = r.wallet === account?.address
                  return (
                    <Animated.View key={r.wallet} entering={FadeInDown.delay(Math.min(i, 10) * 35)}>
                      <Press onPress={() => router.push(`/receipt/${league.id}/${r.wallet}`)} label={`${displayName(r.wallet, r.name)}, rank ${r.rank}`}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 12,
                            paddingVertical: 12,
                            paddingHorizontal: 14,
                            minHeight: 64,
                            borderRadius: R.md,
                            backgroundColor: you ? C.sunSoft : C.card,
                          }}
                        >
                          <T style={{ fontFamily: F.serif, fontSize: 24, width: 34, color: r.rank <= 3 ? [C.gold, C.silver, C.bronze][r.rank - 1] : C.faint }}>
                            {r.rank}
                          </T>
                          <Avatar wallet={r.wallet} name={r.name} size={40} me={you} />
                          <View style={{ flex: 1 }}>
                            <T v="strong" numberOfLines={1}>
                              {you ? 'You' : displayName(r.wallet, r.name)}
                            </T>
                            <T v="caption" style={{ fontSize: 13 }} numberOfLines={1}>
                              {r.trades} trades{r.best ? ` · best ${r.best.symbol}` : ''}
                            </T>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <T style={{ fontFamily: F.serif, fontSize: 24, lineHeight: 28, color: tone(r.pnlUsd) }}>{compact(r.pnlUsd)}</T>
                            <T style={{ fontFamily: F.semibold, fontSize: 12, color: C.dim }}>{pct(r.roiBps)}</T>
                          </View>
                        </View>
                      </Press>
                    </Animated.View>
                  )
                })}
              </View>

              {league.kind === 'friends' && !league.settled ? (
                <Card style={{ alignItems: 'center', gap: 12 }}>
                  <T v="title">Bring your friends</T>
                  {showCode ? (
                    <View style={{ padding: 14, backgroundColor: C.white, borderRadius: R.md, borderWidth: 1, borderColor: C.line }}>
                      <QRCode value={`flexd://league/${id}`} size={210} color={C.ink} backgroundColor={C.white} />
                    </View>
                  ) : null}
                  <T v="caption" style={{ textAlign: 'center' }}>
                    They scan the code in Flexd, or open the link. No Seeker needed here.
                  </T>
                  <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
                    <Button kind="ghost" label={showCode ? 'Hide code' : 'Show code'} style={{ flex: 1 }} onPress={() => setShowCode(!showCode)} />
                    <Button
                      label="Send link"
                      style={{ flex: 1 }}
                      onPress={() => void Share.share({ message: `Fly against me in "${league.name}" on Flexd. Real PnL, no screenshots: ${inviteUrl}` })}
                    />
                  </View>
                </Card>
              ) : null}
            </>
          ) : null}
        </View>
      </Animated.ScrollView>
      <StatusScrim style={scrim.style} />

      {league && hasBar ? (
        <BottomBar>
          {canClaim ? (
            <Button kind="sun" label={`Claim ${(Number(league.payouts[place]) / 1e6).toLocaleString()} SKR`} busy={claim.isPending} onPress={() => claim.mutate(league)} />
          ) : canJoin ? (
            <Button label="Take off in this league" busy={join.isPending} onPress={() => join.mutate(league)} />
          ) : needsSeeker ? (
            <Button kind="sun" label="Verify your Seeker to join" onPress={() => router.push('/home')} />
          ) : mine ? (
            <Button label="My flight log" onPress={() => router.push(`/receipt/${league.id}/${account!.address}`)} />
          ) : null}
          {join.error || claim.error ? (
            <T v="caption" style={{ color: C.down, textAlign: 'center' }}>
              {friendlyError((join.error ?? claim.error)!.message)}
            </T>
          ) : null}
        </BottomBar>
      ) : null}
      <WalletWait visible={join.isPending || claim.isPending} what={claim.isPending ? 'Approve claiming your prize' : `Approve joining ${league?.name ?? 'the league'}`} />
    </View>
  )
}
