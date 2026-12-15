import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { RefreshControl, ScrollView, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Button, Card, ErrorState, friendlyError, Pill, Press, Skeleton, StatusScrim, T, WalletWait } from '../../components/ui/base'
import { C, F, RULE } from '../../constants/theme'
import { useLeagues, useMe, type League } from '../../lib/api'
import { timeLeft } from '../../lib/format'
import { useJoinLeague } from '../../lib/program'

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
        <View style={{ gap: 4 }}>
          <T v="label" style={{ color: C.red }}>This week</T>
          <T v="hero" style={{ fontSize: 64, lineHeight: 68 }}>Leagues</T>
          <T v="caption">Pick a table. Everyone in it starts at $0 when they join.</T>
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

        <T v="display" style={{ marginTop: 14 }}>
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
            <T v="display" style={{ marginTop: 14 }}>
              Finished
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

/** A league as a fixture card: kicker, name, the numbers, and a join button. */
function LeagueTile({ league, joined, verified, index }: { league: League; joined: boolean; verified: boolean; index: number }) {
  const join = useJoinLeague()
  const blurb = BLURB[league.sector] ?? BLURB[league.kind]
  const canJoin = !joined && !league.settled && (!league.requiresSeeker || verified)
  const kicker = league.kind === 'friends' ? 'Private' : league.kind === 'global' ? 'Main event' : league.sector.replace('-', ' ')

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(400)}>
      <Press onPress={() => router.push(`/league/${league.id}`)} label={league.name}>
        <View style={[RULE, { paddingTop: 12, gap: 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T v="label" style={{ color: C.red, flex: 1 }}>{kicker}</T>
            {joined ? <Pill label="You're in" color={C.ink} filled /> : league.requiresSeeker ? <Pill label="Seeker only" color={C.ink} /> : null}
          </View>
          <T v="display" style={{ fontSize: 38, lineHeight: 44 }}>{league.name}</T>
          <T v="caption">{blurb}</T>
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 10, marginTop: 4 }}>
            <Fact label="Players" value={String(league.memberCount)} />
            <Fact label="Pot" value={Number(league.prize) > 0 ? `${Number(league.prize).toLocaleString()} SKR` : '—'} color={C.gold} />
            <Fact label={league.settled ? 'Status' : 'Ends in'} value={league.settled ? 'Final' : timeLeft(league.endsAt).replace(' left', '')} />
          </View>
          {canJoin ? <Button kind="red" label="Join" busy={join.isPending} onPress={() => join.mutate(league)} style={{ marginTop: 4 }} /> : null}
          {join.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(join.error.message)}</T> : null}
        </View>
      </Press>
      <WalletWait visible={join.isPending} what={`Approve joining ${league.name}`} />
    </Animated.View>
  )
}

function Fact({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="label">{label}</T>
      <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.display, fontSize: 24, lineHeight: 30, color: color ?? C.ink }}>
        {value}
      </T>
    </View>
  )
}
