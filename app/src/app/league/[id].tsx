import { router, useLocalSearchParams } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { RefreshControl, ScrollView, Share, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Standings } from '../../components/table'
import { BottomBar, Button, Card, ErrorState, friendlyError, IconButton, Skeleton, StatusScrim, T, WalletWait } from '../../components/ui/base'
import { SITE } from '../../constants/config'
import { C, F, R, RULE } from '../../constants/theme'
import { useLeague, useMe } from '../../lib/api'
import { timeLeft } from '../../lib/format'
import { useClaim, useJoinLeague } from '../../lib/program'

export default function LeagueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const insets = useSafeAreaInsets()
  const { account } = useSeekerWallet()
  const q = useLeague(id)
  const me = useMe(account?.address)
  const join = useJoinLeague()
  const claim = useClaim()
  const [showCode, setShowCode] = useState(false)

  const league = q.data?.league
  const board = q.data?.board ?? []
  const mine = board.find((r) => r.wallet === account?.address)
  const place = league ? league.winners.indexOf(account?.address ?? '') : -1
  const canClaim = !!league?.settled && place >= 0 && !league.claimed[place] && league.payouts[place] !== '0'
  const canJoin = !!league && !mine && !league.settled && (!league.requiresSeeker || !!me.data?.seekerVerified)
  const needsSeeker = !!league && !mine && !league.settled && league.requiresSeeker && !me.data?.seekerVerified
  const inviteUrl = `${SITE}/l/${id}`
  const hasBar = canClaim || canJoin || needsSeeker || !!mine

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 10, paddingHorizontal: 20, gap: 16, paddingBottom: insets.bottom + (hasBar ? 130 : 40) }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton glyph="‹" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/leagues'))} />
          <T style={{ fontFamily: F.display, fontSize: 24, lineHeight: 32, flex: 1 }}>FLEXD</T>
          {league && !league.settled ? (
            <View style={{ borderWidth: 1.5, borderColor: C.ink, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 }}>
              <T v="label" style={{ color: C.ink }}>{timeLeft(league.endsAt)}</T>
            </View>
          ) : null}
        </View>
          {q.error ? <ErrorState message={q.error.message} onRetry={() => void q.refetch()} /> : null}
          {q.isLoading ? <Skeleton height={300} /> : null}
          {league ? (
            <>
              <View style={{ gap: 4 }}>
                <T v="label" style={{ color: C.red }}>
                  {league.settled ? 'Final table · settled on Solana' : league.requiresSeeker ? 'Seeker league · live table' : 'Live table'}
                </T>
                <T v="hero" style={{ fontSize: 56, lineHeight: 60 }}>{league.name}</T>
                <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
                  <T v="strong">{league.memberCount} players</T>
                  {Number(league.prize) > 0 ? <T v="strong" style={{ color: C.gold }}>{Number(league.prize).toLocaleString()} SKR pot</T> : null}
                </View>
              </View>

              {board.length === 0 && !q.isLoading ? (
                <View style={[RULE, { paddingTop: 14 }]}>
                  <T v="caption">Nobody's on the table yet. First in sets the pace.</T>
                </View>
              ) : (
                <Standings rows={board} me={account?.address} leagueId={league.id} detail />
              )}

              {league.kind === 'friends' && !league.settled ? (
                <Card style={{ alignItems: 'center', gap: 12 }}>
                  <T v="display">Bring your friends</T>
                  {showCode ? (
                    <View style={{ padding: 14, backgroundColor: C.white, borderRadius: R.md, borderWidth: 1, borderColor: C.line }}>
                      <QRCode value={inviteUrl} size={210} color={C.ink} backgroundColor={C.white} />
                    </View>
                  ) : null}
                  <T v="caption" style={{ textAlign: 'center' }}>
                    They scan the code in Flexd, or open the link. No Seeker needed here.
                  </T>
                  <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
                    <Button kind="ghost" label={showCode ? 'Hide code' : 'Show code'} style={{ flex: 1 }} onPress={() => setShowCode(!showCode)} />
                    <Button
                      kind="red"
                      label="Send link"
                      style={{ flex: 1 }}
                      onPress={() => void Share.share({ message: `Play me in "${league.name}" on Flexd. Real PnL, no screenshots: ${inviteUrl}` })}
                    />
                  </View>
                </Card>
              ) : null}
            </>
          ) : null}
      </ScrollView>
      <StatusScrim />

      {league && hasBar ? (
        <BottomBar>
          {canClaim ? (
            <Button kind="red" label={`Claim ${(Number(league.payouts[place]) / 1e6).toLocaleString()} SKR`} busy={claim.isPending} onPress={() => claim.mutate(league)} />
          ) : canJoin ? (
            <Button kind="red" label="Join this league" busy={join.isPending} onPress={() => join.mutate(league)} />
          ) : needsSeeker ? (
            <Button kind="red" label="Verify your Seeker to join" onPress={() => router.push('/home')} />
          ) : mine ? (
            <Button label="My receipt" onPress={() => router.push(`/receipt/${league.id}/${account!.address}`)} />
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
