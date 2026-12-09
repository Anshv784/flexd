import { router } from 'expo-router'
import { useEffect } from 'react'
import { openURL } from 'expo-linking'
import { RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Avatar } from '../../components/ui/avatar'
import { Button, Card, Pill, Press, Stat, T, useCountUp } from '../../components/ui/base'
import { Sparkline } from '../../components/ui/sparkline'
import { explorer } from '../../constants/config'
import { C, F, R, tone } from '../../constants/theme'
import { useLeagues, useMe, usePreview, type Entry } from '../../lib/api'
import { ago, displayName, money, pct, timeLeft } from '../../lib/format'
import { useJoinLeague, useVerifySeeker } from '../../lib/program'
import { rememberWallet, syncRanks } from '../../lib/background'

export default function Home() {
  const insets = useSafeAreaInsets()
  const { account } = useSeekerWallet()
  const wallet = account?.address
  const me = useMe(wallet)
  const entries = me.data?.entries ?? []
  useEffect(() => {
    if (!wallet) return
    void rememberWallet(wallet).then(() => syncRanks().catch(() => undefined))
  }, [wallet, me.data?.entries.length])

  const main = entries.find((e) => e.league.kind === 'global' && !e.league.settled) ?? entries.find((e) => !e.league.settled) ?? entries[0]

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120, paddingHorizontal: 20, gap: 16 }}
      refreshControl={<RefreshControl refreshing={me.isRefetching} onRefresh={() => void me.refetch()} tintColor={C.up} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {wallet ? <Avatar wallet={wallet} name={me.data?.name} size={40} /> : null}
        <View style={{ flex: 1 }}>
          <T v="label">Signed in</T>
          <T style={{ fontFamily: F.display, fontSize: 18 }}>{wallet ? displayName(wallet, me.data?.name) : ''}</T>
        </View>
        {me.data?.seekerVerified ? <Pill label="SEEKER" color={C.up} /> : null}
      </View>

      {me.data && !me.data.seekerVerified ? <VerifyCard /> : null}
      {main ? <WeekHero entry={main} /> : me.isLoading ? <Skeleton /> : <FirstWeek wallet={wallet!} verified={!!me.data?.seekerVerified} />}

      {entries.filter((e) => e !== main).length ? (
        <View style={{ gap: 10 }}>
          <T v="label" style={{ marginTop: 8 }}>
            Your other leagues
          </T>
          {entries
            .filter((e) => e !== main)
            .map((e) => (
              <EntryRow key={e.league.address} e={e} />
            ))}
        </View>
      ) : null}
    </ScrollView>
  )
}

function WeekHero({ entry }: { entry: Entry }) {
  const { width } = useWindowDimensions()
  const { account } = useSeekerWallet()
  const snap = entry.snapshot
  const pnl = useCountUp(entry.pnlUsd)
  const color = tone(entry.pnlUsd)

  return (
    <Animated.View entering={FadeInDown.springify()} style={{ gap: 16 }}>
      <Card style={{ padding: 22, gap: 6, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T v="label" style={{ flex: 1 }}>
            {entry.league.name} · {timeLeft(entry.league.endsAt)}
          </T>
          <Pill label="LIVE ON-CHAIN" color={C.up} />
        </View>
        <T adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: F.display, fontSize: 64, letterSpacing: -3, color, marginTop: 10 }}>
          {money(pnl)}
        </T>
        <T style={{ fontFamily: F.display, fontSize: 20, color }}>{pct(entry.roiBps)} return this week</T>

        <View style={{ marginHorizontal: -22, marginTop: 14 }}>
          <Sparkline points={snap?.history ?? []} width={width - 40} height={90} />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
          <Stat label="Rank" value={`#${entry.rank} of ${entry.of}`} />
          <Stat label="Trades" value={String(entry.trades)} />
          <Stat label="Prize pot" value={`${Number(entry.league.prize).toLocaleString()} SKR`} />
        </View>
      </Card>

      {entry.rank > 1 && entry.gapToNext > 0 ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.raised }}>
          <T style={{ fontFamily: F.display, fontSize: 32, color: C.gold }}>#{entry.rank - 1}</T>
          <T v="body" style={{ flex: 1, lineHeight: 22 }}>
            You're <T style={{ fontFamily: F.display, color: C.gold }}>{money(entry.gapToNext, { sign: false })}</T> behind the next spot. One good trade.
          </T>
        </Card>
      ) : entry.rank === 1 && entry.of > 1 ? (
        <Card style={{ backgroundColor: C.raised }}>
          <T style={{ fontFamily: F.display, fontSize: 20, color: C.gold }}>You're leading the league.</T>
        </Card>
      ) : null}

      {snap?.best || snap?.worst ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {snap.best ? <TokenTile title="Best" symbol={snap.best.symbol} value={snap.best.pnlUsd} /> : null}
          {snap.worst ? <TokenTile title="Worst" symbol={snap.worst.symbol} value={snap.worst.pnlUsd} /> : null}
        </View>
      ) : null}

      {snap?.why ? (
        <Card style={{ gap: 8 }}>
          <T v="label">Why {snap.best?.symbol} moved</T>
          <T style={{ fontFamily: F.display, fontSize: 18 }}>{snap.why.title}</T>
          <T v="caption">{snap.why.description}</T>
          <T v="mono" style={{ color: C.faint }}>
            CoinGecko AI Coin Insights
          </T>
        </Card>
      ) : null}

      <Button label="Open my receipt" onPress={() => router.push(`/receipt/${entry.league.id}/${account!.address}`)} />
      {snap ? (
        <Press onPress={() => snap.postedTx && void openURL(explorer(`tx/${snap.postedTx}`))} haptic="none">
          <T v="mono" style={{ textAlign: 'center' }}>
            Scored {ago(snap.updatedAt)} from {snap.trades} trades{snap.postedTx ? ' · see the on-chain post ↗' : ''}
          </T>
        </Press>
      ) : null}
    </Animated.View>
  )
}

function TokenTile({ title, symbol, value }: { title: string; symbol: string; value: number }) {
  return (
    <Card style={{ flex: 1, gap: 6, padding: 16 }}>
      <T v="label">{title}</T>
      <T numberOfLines={1} style={{ fontFamily: F.display, fontSize: 22 }}>
        {symbol}
      </T>
      <T style={{ fontFamily: F.display, fontSize: 16, color: tone(value) }}>{money(value)}</T>
    </Card>
  )
}

function EntryRow({ e }: { e: Entry }) {
  return (
    <Press onPress={() => router.push(`/league/${e.league.id}`)}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T style={{ fontFamily: F.display, fontSize: 17 }}>{e.league.name}</T>
          <T v="caption">
            #{e.rank} of {e.of} · {e.league.settled ? 'Finished' : timeLeft(e.league.endsAt)}
          </T>
        </View>
        <T style={{ fontFamily: F.display, fontSize: 20, color: tone(e.pnlUsd) }}>{money(e.pnlUsd)}</T>
      </Card>
    </Press>
  )
}

function VerifyCard() {
  const verify = useVerifySeeker()
  return (
    <Card style={{ gap: 12, borderColor: `${C.up}55` }}>
      <T style={{ fontFamily: F.display, fontSize: 22 }}>Prove you're on a Seeker</T>
      <T v="caption">
        Sign in once. We check your wallet for the Seeker Genesis Token on mainnet and record it on Solana. Each phone can verify one wallet,
        so nobody farms the board.
      </T>
      <Button label="Verify my Seeker" busy={verify.isPending} onPress={() => verify.mutate()} />
      {verify.error ? <T v="caption" style={{ color: C.down }}>{verify.error.message}</T> : null}
      {verify.data ? <T v="caption" style={{ color: C.up }}>Verified. Genesis Token {verify.data.sgtMint.slice(0, 8)}… is now yours on Flexd.</T> : null}
    </Card>
  )
}

/** Before the first league: show the wallet's real numbers so joining feels earned. */
function FirstWeek({ wallet, verified }: { wallet: string; verified: boolean }) {
  const preview = usePreview(wallet)
  const leagues = useLeagues()
  const join = useJoinLeague()
  const global = leagues.data?.find((l) => l.kind === 'global' && !l.settled)
  const p = preview.data
  const total = p ? p.realizedUsd + p.unrealizedUsd : 0

  return (
    <Animated.View entering={FadeInDown.springify()} style={{ gap: 16 }}>
      <Card style={{ gap: 14 }}>
        <T v="label">Your trading, according to CoinGecko</T>
        {p ? (
          <>
            <T adjustsFontSizeToFit numberOfLines={1} style={{ fontFamily: F.display, fontSize: 48, letterSpacing: -2, color: tone(total) }}>
              {money(total)}
            </T>
            <T v="caption">All-time PnL across {p.tokensTraded} Solana tokens</T>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Stat label="Trades, 7d" value={String(p.trades7d)} />
              <Stat label="Volume, 7d" value={money(p.volume7dUsd, { sign: false })} />
              <Stat label="Best" value={p.best[0]?.symbol ?? '—'} color={C.up} />
            </View>
          </>
        ) : (
          <T v="caption">{preview.isLoading ? 'Reading your on-chain history…' : 'No Solana trades found for this wallet yet.'}</T>
        )}
      </Card>

      {global ? (
        <Card style={{ gap: 12, backgroundColor: C.raised }}>
          <T style={{ fontFamily: F.display, fontSize: 24 }}>{global.name}</T>
          <T v="caption">
            {global.memberCount} traders · {Number(global.prize).toLocaleString()} SKR pot · {timeLeft(global.endsAt)}. Your score starts from the
            moment you join.
          </T>
          <Button
            label={verified ? 'Join this week' : 'Verify your Seeker to join'}
            disabled={!verified}
            busy={join.isPending}
            onPress={() => join.mutate(global)}
          />
          {join.error ? <T v="caption" style={{ color: C.down }}>{join.error.message}</T> : null}
          <Press onPress={() => router.push('/leagues')} haptic="none">
            <T v="caption" style={{ textAlign: 'center', color: C.text }}>
              Or start a friends league, no Seeker needed →
            </T>
          </Press>
        </Card>
      ) : null}
    </Animated.View>
  )
}

function Skeleton() {
  return <View style={{ height: 380, borderRadius: R.lg, backgroundColor: C.card, opacity: 0.6 }} />
}
