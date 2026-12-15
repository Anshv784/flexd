import { openURL } from 'expo-linking'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Section, Standings } from '../../components/table'
import { Avatar } from '../../components/ui/avatar'
import { Button, Card, ErrorState, friendlyError, Press, Skeleton, Stat, StatusScrim, T, useCountUp, WalletWait } from '../../components/ui/base'
import { Sparkline } from '../../components/ui/sparkline'
import { explorer } from '../../constants/config'
import { C, F, RULE, tone } from '../../constants/theme'
import { useLeague, useLeagues, useMe, usePreview, type Entry, type League } from '../../lib/api'
import { rememberWallet, syncRanks } from '../../lib/background'
import { ago, compact, money, pct, timeLeft } from '../../lib/format'
import { useJoinLeague, useVerifySeeker } from '../../lib/program'

export default function Home() {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { account } = useSeekerWallet()
  const wallet = account?.address
  const me = useMe(wallet)
  const entries = me.data?.entries ?? []
  const main = entries.find((e) => e.league.kind === 'global' && !e.league.settled) ?? entries.find((e) => !e.league.settled) ?? entries[0]

  useEffect(() => {
    if (!wallet) return
    void rememberWallet(wallet).then(() => syncRanks().catch(() => undefined))
  }, [wallet, me.data?.entries.length])

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: 40, paddingHorizontal: 20, gap: 14 }}
        refreshControl={<RefreshControl refreshing={me.isRefetching} onRefresh={() => void me.refetch()} />}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T style={{ fontFamily: F.display, fontSize: 32, lineHeight: 40 }}>FLEXD</T>
          <View style={{ flex: 1 }} />
          {main && !main.league.settled ? (
            <View style={{ borderWidth: 1.5, borderColor: C.ink, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 }}>
              <T v="label" style={{ color: C.ink }}>{timeLeft(main.league.endsAt)}</T>
            </View>
          ) : null}
          {wallet ? (
            <Press onPress={() => router.push('/me')} haptic="none" label="Me">
              <Avatar wallet={wallet} name={me.data?.name} size={36} me />
            </Press>
          ) : null}
        </View>

        {me.error ? <ErrorState message={me.error.message} onRetry={() => void me.refetch()} /> : null}
        {me.isLoading ? (
          <>
            <Skeleton height={150} />
            <Skeleton height={220} />
          </>
        ) : null}
        {me.data && !me.data.seekerVerified ? <VerifyCard /> : null}
        {main ? <WeekBody entry={main} width={width} /> : me.data ? <FirstWeek wallet={wallet!} verified={me.data.seekerVerified} /> : null}

        {entries.filter((e) => e !== main).length ? (
          <View>
            <Section title="Your other leagues" />
            <View style={RULE}>
              {entries
                .filter((e) => e !== main)
                .map((e) => (
                  <EntryRow key={e.league.address} e={e} />
                ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <StatusScrim />
    </View>
  )
}

/** The headline: where you stand this week, set like the top of a results page. */
function Headline({ entry }: { entry: Entry }) {
  const pnl = useCountUp(entry.pnlUsd)
  return (
    <Animated.View entering={FadeInDown.duration(450)}>
      <T v="label" style={{ color: C.red }}>
        Your week · {entry.league.name}
      </T>
      <T style={{ fontFamily: F.display, fontSize: 58, lineHeight: 64, marginTop: 4 }} adjustsFontSizeToFit numberOfLines={1}>
        {ordinal(entry.rank)} OF {entry.of}
      </T>
      <T style={{ fontFamily: F.display, fontSize: 54, lineHeight: 60, color: tone(entry.pnlUsd) }} adjustsFontSizeToFit numberOfLines={1}>
        {money(pnl)}
      </T>
      <T style={{ fontFamily: F.medium, fontSize: 14, color: C.dim, marginTop: 2 }}>
        {pct(entry.roiBps)} this week{entry.snapshot ? ` · scored ${ago(entry.snapshot.updatedAt)}` : ''}
      </T>
    </Animated.View>
  )
}

const ordinal = (n: number) => {
  const s = ['TH', 'ST', 'ND', 'RD']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}

function WeekBody({ entry, width }: { entry: Entry; width: number }) {
  const { account } = useSeekerWallet()
  const board = useLeague(String(entry.league.id))
  const snap = entry.snapshot
  return (
    <View style={{ gap: 14 }}>
      <Headline entry={entry} />

      <View style={[RULE, { flexDirection: 'row', paddingTop: 12, gap: 10 }]}>
        <Stat label="Trades" value={String(entry.trades)} />
        <View style={{ width: 1, backgroundColor: C.line }} />
        <Stat label="Players" value={String(entry.of)} />
        <View style={{ width: 1, backgroundColor: C.line }} />
        <Stat label="Prize pot" value={`${compact(Number(entry.league.prize)).replace(/^\+?\$/, '')} SKR`} color={C.gold} />
      </View>

      {entry.rank > 1 && entry.gapToNext > 0 ? (
        <View style={{ backgroundColor: C.red, borderRadius: 6, padding: 16, gap: 2 }}>
          <T v="label" style={{ color: '#FFD9CF' }}>To pass #{entry.rank - 1}</T>
          <T style={{ fontFamily: F.display, fontSize: 34, lineHeight: 40, color: C.white }}>{money(entry.gapToNext, { sign: false })} TO GO</T>
          <T style={{ fontFamily: F.medium, fontSize: 14, color: '#FFE7E0' }}>One good trade moves you up the table.</T>
        </View>
      ) : entry.rank === 1 && entry.of > 1 ? (
        <View style={{ backgroundColor: C.ink, borderRadius: 6, padding: 16 }}>
          <T style={{ fontFamily: F.display, fontSize: 30, lineHeight: 36, color: C.paper }}>TOP OF THE TABLE.</T>
        </View>
      ) : null}

      {board.data?.board.length ? (
        <View>
          <Section title="Standings" action="Full table" onAction={() => router.push(`/league/${entry.league.id}`)} />
          <Standings rows={board.data.board} me={account?.address} leagueId={entry.league.id} limit={6} />
        </View>
      ) : null}

      <View>
        <Section title="Your week so far" />
        <View style={[RULE, { paddingTop: 8 }]}>
          <Sparkline points={snap?.history ?? []} width={width - 40} height={110} />
        </View>
      </View>

      {snap?.best || snap?.worst ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {snap.best ? <TokenTile title="Lifted you" symbol={snap.best.symbol} value={snap.best.pnlUsd} /> : null}
          {snap.worst ? <TokenTile title="Dragged you" symbol={snap.worst.symbol} value={snap.worst.pnlUsd} /> : null}
        </View>
      ) : null}

      {snap?.why ? (
        <View style={[RULE, { paddingTop: 12, gap: 6 }]}>
          <T v="label" style={{ color: C.red }}>Why {snap.best?.symbol} moved</T>
          <T style={{ fontFamily: F.bold, fontSize: 19, lineHeight: 25 }}>{snap.why.title}</T>
          <T v="caption">{snap.why.description}</T>
          <T v="mono" style={{ marginTop: 4 }}>
            CoinGecko AI Coin Insights
          </T>
        </View>
      ) : null}

      <Button kind="red" label="Open my receipt" onPress={() => router.push(`/receipt/${entry.league.id}/${account!.address}`)} />
      {snap ? (
        <Press onPress={() => snap.postedTx && void openURL(explorer(`tx/${snap.postedTx}`))} haptic="none" style={{ minHeight: 44, justifyContent: 'center' }}>
          <T v="mono" style={{ textAlign: 'center' }}>
            Scored {ago(snap.updatedAt)} from {snap.trades} trades{snap.postedTx ? ' · view on Solana ↗' : ''}
          </T>
        </Press>
      ) : null}
    </View>
  )
}

function TokenTile({ title, symbol, value }: { title: string; symbol: string; value: number }) {
  return (
    <View style={[RULE, { flex: 1, gap: 2, paddingTop: 10 }]}>
      <T v="label">{title}</T>
      <T numberOfLines={1} style={{ fontFamily: F.display, fontSize: 34, lineHeight: 42 }}>
        {symbol}
      </T>
      <T style={{ fontFamily: F.monoBold, fontSize: 15, color: tone(value) }}>{money(value)}</T>
    </View>
  )
}

function EntryRow({ e }: { e: Entry }) {
  return (
    <Press onPress={() => router.push(`/league/${e.league.id}`)} label={e.league.name}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, gap: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <T style={{ fontFamily: F.display, fontSize: 26, lineHeight: 34, width: 44 }}>#{e.rank}</T>
        <View style={{ flex: 1, gap: 2 }}>
          <T style={{ fontFamily: F.semibold, fontSize: 16 }}>{e.league.name}</T>
          <T style={{ fontFamily: F.sans, fontSize: 13, color: C.dim }}>
            of {e.of} · {e.league.settled ? 'Finished' : timeLeft(e.league.endsAt)}
          </T>
        </View>
        <T style={{ fontFamily: F.monoBold, fontSize: 15, color: tone(e.pnlUsd) }}>{compact(e.pnlUsd)}</T>
        <T style={{ fontSize: 22, color: C.faint }}>›</T>
      </View>
    </Press>
  )
}

function VerifyCard() {
  const verify = useVerifySeeker()
  return (
    <Card style={{ gap: 10, borderColor: C.red, borderWidth: 2 }}>
      <T v="label" style={{ color: C.red }}>One phone, one player</T>
      <T v="title" style={{ fontSize: 28, lineHeight: 34 }}>
        Prove you're on a Seeker
      </T>
      <T v="caption">
        Sign once. We check your wallet holds the Seeker Genesis Token and note it on Solana. One phone, one player, so nobody floods the table
        with spare wallets.
      </T>
      <Button kind="red" label="Verify my Seeker" busy={verify.isPending} onPress={() => verify.mutate()} />
      {verify.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(verify.error.message)}</T> : null}
      {verify.data ? <T v="caption" style={{ color: C.up }}>Verified. You can join the Seeker leagues now.</T> : null}
      <WalletWait visible={verify.isPending} what="Sign the message to prove this wallet is yours" />
    </Card>
  )
}

/** Before the first league: show the wallet's real numbers so joining feels earned. */
function FirstWeek({ wallet, verified }: { wallet: string; verified: boolean }) {
  const preview = usePreview(wallet)
  const leagues = useLeagues()
  const join = useJoinLeague()
  const global = leagues.data?.find((l: League) => l.kind === 'global' && !l.settled)
  const p = preview.data
  const total = p ? p.realizedUsd + p.unrealizedUsd : 0

  return (
    <Animated.View entering={FadeInDown.springify().damping(16)} style={{ gap: 14 }}>
      <View style={[RULE, { gap: 8, paddingTop: 12 }]}>
        <T v="label" style={{ color: C.red }}>Your trading so far, by CoinGecko</T>
        {p ? (
          <>
            <T v="hero" adjustsFontSizeToFit numberOfLines={1} style={{ color: tone(total) }}>
              {money(total)}
            </T>
            <T v="caption">All-time PnL across {p.tokensTraded} Solana tokens</T>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Stat label="Trades, 7d" value={String(p.trades7d)} />
              <Stat label="Volume, 7d" value={compact(p.volume7dUsd).replace('+', '')} />
              <Stat label="Best" value={p.best[0]?.symbol ?? '—'} />
            </View>
          </>
        ) : preview.isLoading ? (
          <Skeleton height={90} />
        ) : (
          <T v="caption">No Solana trades found for this wallet yet.</T>
        )}
      </View>

      {global ? (
        <Card style={{ gap: 10 }}>
          <T v="title">{global.name}</T>
          <T v="caption">
            {global.memberCount} players · {Number(global.prize).toLocaleString()} SKR pot · {timeLeft(global.endsAt)}. Your score starts at $0
            the moment you join.
          </T>
          <Button kind="red" label={verified ? 'Join this week' : 'Verify your Seeker to join'} disabled={!verified} busy={join.isPending} onPress={() => join.mutate(global)} />
          {join.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(join.error.message)}</T> : null}
          <Press onPress={() => router.push('/leagues')} haptic="none" style={{ minHeight: 44, justifyContent: 'center' }}>
            <T v="strong" style={{ textAlign: 'center', fontSize: 15 }}>
              Or play with friends, no Seeker needed ›
            </T>
          </Press>
          <WalletWait visible={join.isPending} what={`Approve joining ${global.name}`} />
        </Card>
      ) : null}
    </Animated.View>
  )
}
