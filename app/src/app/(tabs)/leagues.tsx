import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BalloonArt } from '../../components/balloon'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Sky } from '../../components/sky'
import { Button, Card, ErrorState, friendlyError, Pill, Press, Skeleton, StatusScrim, T, WalletWait } from '../../components/ui/base'
import { C, F, R, shadow } from '../../constants/theme'
import { useLeagues, useMe, type League } from '../../lib/api'
import { timeLeft } from '../../lib/format'
import { useJoinLeague } from '../../lib/program'
import { skyAt, weekT } from '../../lib/sky'

const BLURB: Record<string, string> = {
  global: 'Every Solana trade counts. Verified Seekers only.',
  'long-tail': "Only tokens CoinGecko doesn't list on its main markets, or ones fresh off a launchpad. The deep end.",
  friends: 'Invite only. Settle the group chat.',
}

export default function Leagues() {
  const insets = useSafeAreaInsets()
  const { account } = useSeekerWallet()
  const leagues = useLeagues()
  const me = useMe(account?.address)
  const joined = new Set(me.data?.entries.map((e) => e.league.address))
  const all = leagues.data ?? []
  const weekly = all.filter((l) => l.kind !== 'friends' && !l.settled)
  const friends = all.filter((l) => l.kind === 'friends' && !l.settled && (joined.has(l.address) || l.creator === account?.address))
  const past = all.filter((l) => l.settled && joined.has(l.address))

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: insets.bottom + 110, paddingHorizontal: 20, gap: 16 }}
        refreshControl={<RefreshControl refreshing={leagues.isRefetching} onRefresh={() => void leagues.refetch()} />}
      >
        <View style={{ gap: 2 }}>
          <T v="display">Leagues</T>
          <T v="caption">Pick a sky. Everyone in it starts at $0 when they join.</T>
        </View>

        {leagues.error ? <ErrorState message={leagues.error.message} onRetry={() => void leagues.refetch()} /> : null}
        {leagues.isLoading ? (
          <>
            <Skeleton height={250} />
            <Skeleton height={250} />
          </>
        ) : null}

        {weekly.map((l, i) => (
          <LeagueTile key={l.address} league={l} joined={joined.has(l.address)} verified={!!me.data?.seekerVerified} index={i} />
        ))}

        <T v="title" style={{ marginTop: 10 }}>
          With friends
        </T>
        {friends.map((l, i) => (
          <LeagueTile key={l.address} league={l} joined={joined.has(l.address)} verified index={i} />
        ))}
        <Card style={{ gap: 12 }}>
          <T v="caption">Start a private league and send the code. Friends leagues don't need a Seeker.</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Start one" style={{ flex: 1 }} onPress={() => router.push('/create')} />
            <Button label="Scan a code" kind="ghost" style={{ flex: 1 }} onPress={() => router.push('/scan')} />
          </View>
        </Card>

        {past.length ? (
          <>
            <T v="title" style={{ marginTop: 10 }}>
              Landed
            </T>
            {past.map((l, i) => (
              <LeagueTile key={l.address} league={l} joined verified index={i} />
            ))}
          </>
        ) : null}
      </ScrollView>
      <StatusScrim />
    </View>
  )
}

/** A league as a picture: its own little sky, at its own time of the week, with its pilots in it. */
function LeagueTile({ league, joined, verified, index }: { league: League; joined: boolean; verified: boolean; index: number }) {
  const { width } = useWindowDimensions()
  const join = useJoinLeague()
  const blurb = BLURB[league.sector] ?? BLURB[league.kind]
  const canJoin = !joined && !league.settled && (!league.requiresSeeker || verified)
  const look = skyAt(league.settled ? 1 : weekT(league.startsAt, league.endsAt))
  const w = width - 40
  const pilots = Math.min(5, league.memberCount)

  return (
    <Animated.View entering={FadeInDown.delay(index * 70).springify().damping(16)}>
      <Press onPress={() => router.push(`/league/${league.id}`)} label={league.name}>
        <View style={[{ backgroundColor: C.card, borderRadius: R.lg, overflow: 'hidden' }, shadow]}>
          <View style={{ height: 120 }}>
            <Sky look={look} width={w} height={120} clouds={1} sunScale={0.45} />
            {Array.from({ length: pilots }, (_, i) => (
              <View key={i} style={{ position: 'absolute', left: 24 + (i / Math.max(1, pilots - 1)) * (w - 80) + (((i * 29) % 17) - 8), top: 6 + ((i * 41) % 46) }}>
                <BalloonArt wallet={`${league.address}${i}`} size={24 + ((i * 7) % 10)} />
              </View>
            ))}
            <View style={{ position: 'absolute', left: 14, bottom: 12, flexDirection: 'row', gap: 6 }}>
              {joined ? <Pill label="You're flying" color={C.ink} filled /> : league.requiresSeeker ? <Pill label="Seeker only" color={C.ink} filled /> : null}
            </View>
            <T style={{ position: 'absolute', right: 14, bottom: 14, fontFamily: F.semibold, fontSize: 13, color: look.ink }}>
              {league.settled ? 'Landed' : look.label}
            </T>
          </View>
          <View style={{ padding: 18, gap: 8 }}>
            <T v="title">{league.name}</T>
            <T v="caption">{blurb}</T>
            <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
              <T v="strong" style={{ fontSize: 15 }}>
                {league.memberCount} pilots
              </T>
              {Number(league.prize) > 0 ? (
                <T v="strong" style={{ fontSize: 15, color: C.gold }}>
                  {Number(league.prize).toLocaleString()} SKR
                </T>
              ) : null}
              <T v="strong" style={{ fontSize: 15, color: C.dim }}>
                {league.settled ? 'Finished' : timeLeft(league.endsAt)}
              </T>
            </View>
            {canJoin ? <Button label="Join" busy={join.isPending} onPress={() => join.mutate(league)} style={{ marginTop: 6 }} /> : null}
            {join.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(join.error.message)}</T> : null}
          </View>
        </View>
      </Press>
      <WalletWait visible={join.isPending} what={`Approve joining ${league.name}`} />
    </Animated.View>
  )
}
