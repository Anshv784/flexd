import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Button, Card, Pill, Press, T } from '../../components/ui/base'
import { C, F } from '../../constants/theme'
import { useLeagues, useMe, type League } from '../../lib/api'
import { timeLeft } from '../../lib/format'
import { useJoinLeague } from '../../lib/program'

const BLURB: Record<string, string> = {
  global: 'Every trade on Solana counts. Verified Seekers only.',
  'long-tail': "Only tokens CoinGecko doesn't list on its main markets, or that came out of a launchpad. The real trenches.",
  friends: 'Invite only.',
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
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120, paddingHorizontal: 20, gap: 14 }}
    >
      <T v="title" style={{ fontSize: 34 }}>
        Leagues
      </T>

      <T v="label" style={{ marginTop: 6 }}>
        This week
      </T>
      {weekly.map((l, i) => (
        <LeagueCard key={l.address} league={l} joined={joined.has(l.address)} verified={!!me.data?.seekerVerified} index={i} />
      ))}
      {leagues.isLoading ? <T v="caption">Loading leagues from Solana…</T> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
        <T v="label" style={{ flex: 1 }}>
          With friends
        </T>
      </View>
      {friends.map((l, i) => (
        <LeagueCard key={l.address} league={l} joined={joined.has(l.address)} verified index={i} />
      ))}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button label="Start one" style={{ flex: 1 }} onPress={() => router.push('/create')} />
        <Button label="Scan invite" kind="ghost" style={{ flex: 1 }} onPress={() => router.push('/scan')} />
      </View>

      {past.length ? (
        <>
          <T v="label" style={{ marginTop: 12 }}>
            Finished
          </T>
          {past.map((l, i) => (
            <LeagueCard key={l.address} league={l} joined verified index={i} />
          ))}
        </>
      ) : null}
    </ScrollView>
  )
}

function LeagueCard({ league, joined, verified, index }: { league: League; joined: boolean; verified: boolean; index: number }) {
  const join = useJoinLeague()
  const blurb = BLURB[league.sector] ?? BLURB[league.kind]
  const canJoin = !joined && !league.settled && (!league.requiresSeeker || verified)

  return (
    <Animated.View entering={FadeInDown.delay(index * 70).springify()}>
      <Press onPress={() => router.push(`/league/${league.id}`)}>
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T style={{ fontFamily: F.display, fontSize: 22, flex: 1 }}>{league.name}</T>
            {joined ? <Pill label="IN" color={C.up} filled /> : league.requiresSeeker ? <Pill label="SEEKER ONLY" color={C.gold} /> : null}
          </View>
          <T v="caption">{blurb}</T>
          <View style={{ flexDirection: 'row', gap: 18 }}>
            <T style={{ fontFamily: F.bold, color: C.text }}>{league.memberCount} in</T>
            {Number(league.prize) > 0 ? <T style={{ fontFamily: F.bold, color: C.gold }}>{Number(league.prize).toLocaleString()} SKR</T> : null}
            <T style={{ fontFamily: F.bold, color: C.dim }}>{league.settled ? 'Finished' : timeLeft(league.endsAt)}</T>
          </View>
          {canJoin ? <Button label="Join" busy={join.isPending} onPress={() => join.mutate(league)} style={{ marginTop: 4, height: 50 }} /> : null}
          {join.error ? <T v="caption" style={{ color: C.down }}>{join.error.message}</T> : null}
        </Card>
      </Press>
    </Animated.View>
  )
}
