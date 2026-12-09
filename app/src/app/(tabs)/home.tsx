import { openURL } from 'expo-linking'
import { router, useFocusEffect } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshControl, useWindowDimensions, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Balloon } from '../../components/balloon'
import { useSeekerWallet } from '../../components/seeker-wallet-provider'
import { Hills } from '../../components/sky-board'
import { Sky } from '../../components/sky'
import { Avatar } from '../../components/ui/avatar'
import { Button, Card, ErrorState, friendlyError, Press, Skeleton, Stat, StatusScrim, T, useCountUp, useScrim, WalletWait } from '../../components/ui/base'
import { Sparkline } from '../../components/ui/sparkline'
import { explorer } from '../../constants/config'
import { C, F, R, tone } from '../../constants/theme'
import { useLeagues, useMe, usePreview, type Entry, type League } from '../../lib/api'
import { rememberWallet, syncRanks } from '../../lib/background'
import { ago, compact, displayName, money, pct, timeLeft } from '../../lib/format'
import { useJoinLeague, useVerifySeeker } from '../../lib/program'
import { skyAt, weekT, type SkyLook } from '../../lib/sky'

const SKY_H = 400

export default function Home() {
  const insets = useSafeAreaInsets()
  const scrim = useScrim(SKY_H)
  const { width } = useWindowDimensions()
  const { account } = useSeekerWallet()
  const wallet = account?.address
  const me = useMe(wallet)
  const entries = me.data?.entries ?? []
  const main = entries.find((e) => e.league.kind === 'global' && !e.league.settled) ?? entries.find((e) => !e.league.settled) ?? entries[0]
  const look = useMemo(() => skyAt(weekT(main?.league.startsAt, main?.league.endsAt)), [main?.league.startsAt, main?.league.endsAt])
  const [skyVisible, setSkyVisible] = useState(true)

  useEffect(() => {
    if (!wallet) return
    void rememberWallet(wallet).then(() => syncRanks().catch(() => undefined))
  }, [wallet, me.data?.entries.length])

  // Only animate the sky while this tab is on screen.
  useFocusEffect(
    useCallback(() => {
      setSkyVisible(true)
      return () => setSkyVisible(false)
    }, []),
  )

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style={look.ink === '#FFFFFF' ? 'light' : 'dark'} />
      <Animated.ScrollView
        onScroll={scrim.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
        refreshControl={<RefreshControl refreshing={me.isRefetching} onRefresh={() => void me.refetch()} progressViewOffset={insets.top} />}
      >
        <View style={{ height: SKY_H + insets.top }}>
          {skyVisible ? <Sky look={look} width={width} height={SKY_H + insets.top} clouds={2} /> : <View style={{ ...StyleFill, backgroundColor: look.top }} />}
          <Hills width={width} height={SKY_H + insets.top} top={SKY_H + insets.top - 90} night={look.night} />

          <View style={{ position: 'absolute', top: insets.top + 12, left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {wallet ? <Avatar wallet={wallet} name={me.data?.name} size={40} me /> : null}
            <View style={{ flex: 1 }}>
              <T numberOfLines={1} style={{ fontFamily: F.semibold, fontSize: 16, color: look.ink }}>
                {wallet ? displayName(wallet, me.data?.name) : ''}
              </T>
              <T style={{ fontFamily: F.sans, fontSize: 13, color: look.ink, opacity: 0.8 }}>
                {me.data?.seekerVerified ? 'Verified Seeker' : 'Not verified yet'}
              </T>
            </View>
          </View>

          {main ? <SkyHero entry={main} look={look} width={width} top={insets.top} /> : null}
          {!main && !me.isLoading ? (
            <View style={{ position: 'absolute', top: insets.top + 96, left: 24, right: 24 }}>
              <T style={{ fontFamily: F.serif, fontSize: 44, lineHeight: 46, color: look.ink }}>Not flying yet.</T>
              <T style={{ fontFamily: F.sans, fontSize: 16, color: look.ink, opacity: 0.85, marginTop: 6 }}>Join a league and your trades lift you off.</T>
            </View>
          ) : null}
        </View>

        <View style={{ marginTop: -28, backgroundColor: C.paper, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 20, gap: 14 }}>
          {me.error ? <ErrorState message={me.error.message} onRetry={() => void me.refetch()} /> : null}
          {me.isLoading ? (
            <>
              <Skeleton height={96} />
              <Skeleton height={160} />
            </>
          ) : null}
          {me.data && !me.data.seekerVerified ? <VerifyCard /> : null}
          {main ? <WeekBody entry={main} width={width} /> : me.data ? <FirstWeek wallet={wallet!} verified={me.data.seekerVerified} /> : null}

          {entries.filter((e) => e !== main).length ? (
            <View style={{ gap: 10, marginTop: 6 }}>
              <T v="title" style={{ fontSize: 24 }}>
                Your other leagues
              </T>
              {entries
                .filter((e) => e !== main)
                .map((e) => (
                  <EntryRow key={e.league.address} e={e} />
                ))}
            </View>
          ) : null}
        </View>
      </Animated.ScrollView>
      <StatusScrim style={scrim.style} />
    </View>
  )
}

const StyleFill = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const

/** Your number, written on the sky, with your balloon flying at your rank. */
function SkyHero({ entry, look, width, top }: { entry: Entry; look: SkyLook; width: number; top: number }) {
  const pnl = useCountUp(entry.pnlUsd)
  const climb = entry.of > 1 ? 1 - (entry.rank - 1) / (entry.of - 1) : 1
  const balloonTop = top + 250 - climb * 150
  return (
    <>
      <View style={{ position: 'absolute', top: top + 84, left: 24, right: width * 0.32 }}>
        <T numberOfLines={1} style={{ fontFamily: F.semibold, fontSize: 14, color: look.ink, opacity: 0.85 }}>
          {entry.league.name} · {look.short}
        </T>
        <T adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: F.serif, fontSize: 76, lineHeight: 84, color: look.ink }}>
          {money(pnl)}
        </T>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
          <View style={{ backgroundColor: '#FFFFFFE6', borderRadius: R.pill, paddingHorizontal: 12, height: 32, justifyContent: 'center' }}>
            <T style={{ fontFamily: F.bold, fontSize: 14, color: tone(entry.pnlUsd) }}>
              {entry.pnlUsd >= 0 ? '▲' : '▼'} {pct(entry.roiBps).replace(/^[+−]/, '')}
            </T>
          </View>
          <View style={{ backgroundColor: '#FFFFFFE6', borderRadius: R.pill, paddingHorizontal: 12, height: 32, justifyContent: 'center' }}>
            <T style={{ fontFamily: F.bold, fontSize: 14 }}>
              #{entry.rank} of {entry.of}
            </T>
          </View>
        </View>
      </View>
      <View style={{ position: 'absolute', right: 24, top: balloonTop }}>
        <Balloon wallet="me" size={72} me />
      </View>
    </>
  )
}

function WeekBody({ entry, width }: { entry: Entry; width: number }) {
  const { account } = useSeekerWallet()
  const snap = entry.snapshot
  return (
    <Animated.View entering={FadeInDown.springify().damping(16)} style={{ gap: 14 }}>
      <Card style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <Stat label="Time left" value={timeLeft(entry.league.endsAt).replace(' left', '')} />
        <Stat label="Trades" value={String(entry.trades)} />
        <Stat label="Prize pot" value={`${compact(Number(entry.league.prize)).replace(/^\+?\$/, '')} SKR`} color={C.gold} />
      </Card>

      {entry.rank > 1 && entry.gapToNext > 0 ? (
        <Card style={{ backgroundColor: C.sunSoft, gap: 4 }}>
          <T v="label" style={{ color: '#8A5A00' }}>
            Next balloon up
          </T>
          <T style={{ fontFamily: F.serif, fontSize: 28, lineHeight: 32 }}>
            {money(entry.gapToNext, { sign: false })} <T style={{ fontFamily: F.serifItalic, fontSize: 28 }}>to pass #{entry.rank - 1}</T>
          </T>
          <T v="caption">One good trade puts you above them.</T>
        </Card>
      ) : entry.rank === 1 && entry.of > 1 ? (
        <Card style={{ backgroundColor: C.sunSoft }}>
          <T style={{ fontFamily: F.serif, fontSize: 28 }}>You're flying highest.</T>
        </Card>
      ) : null}

      <Card style={{ paddingHorizontal: 0, paddingBottom: 8, gap: 4 }}>
        <View style={{ paddingHorizontal: 20 }}>
          <T v="label">Your flight path this week</T>
        </View>
        <Sparkline points={snap?.history ?? []} width={width - 40} height={110} />
      </Card>

      {snap?.best || snap?.worst ? (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {snap.best ? <TokenTile title="Lifted you" symbol={snap.best.symbol} value={snap.best.pnlUsd} /> : null}
          {snap.worst ? <TokenTile title="Dragged you" symbol={snap.worst.symbol} value={snap.worst.pnlUsd} /> : null}
        </View>
      ) : null}

      {snap?.why ? (
        <Card style={{ gap: 6 }}>
          <T v="label">Why {snap.best?.symbol} moved</T>
          <T v="strong" style={{ fontSize: 18, lineHeight: 24 }}>
            {snap.why.title}
          </T>
          <T v="caption">{snap.why.description}</T>
          <T v="mono" style={{ marginTop: 4 }}>
            CoinGecko AI Coin Insights
          </T>
        </Card>
      ) : null}

      <Button label="Open my flight log" onPress={() => router.push(`/receipt/${entry.league.id}/${account!.address}`)} />
      <Button kind="ghost" label="See the whole sky" onPress={() => router.push(`/league/${entry.league.id}`)} />
      {snap ? (
        <Press onPress={() => snap.postedTx && void openURL(explorer(`tx/${snap.postedTx}`))} haptic="none" style={{ minHeight: 44, justifyContent: 'center' }}>
          <T v="mono" style={{ textAlign: 'center' }}>
            Scored {ago(snap.updatedAt)} from {snap.trades} trades{snap.postedTx ? ' · view on Solana ↗' : ''}
          </T>
        </Press>
      ) : null}
    </Animated.View>
  )
}

function TokenTile({ title, symbol, value }: { title: string; symbol: string; value: number }) {
  return (
    <Card style={{ flex: 1, gap: 2, padding: 16 }}>
      <T v="label">{title}</T>
      <T numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 30, lineHeight: 34 }}>
        {symbol}
      </T>
      <T style={{ fontFamily: F.bold, fontSize: 15, color: tone(value) }}>{money(value)}</T>
    </Card>
  )
}

function EntryRow({ e }: { e: Entry }) {
  return (
    <Press onPress={() => router.push(`/league/${e.league.id}`)} label={e.league.name}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="strong" style={{ fontSize: 17 }}>
            {e.league.name}
          </T>
          <T v="caption" style={{ fontSize: 14 }}>
            #{e.rank} of {e.of} · {e.league.settled ? 'Finished' : timeLeft(e.league.endsAt)}
          </T>
        </View>
        <T style={{ fontFamily: F.serif, fontSize: 26, color: tone(e.pnlUsd) }}>{compact(e.pnlUsd)}</T>
        <T style={{ fontSize: 24, color: C.faint }}>›</T>
      </Card>
    </Press>
  )
}

function VerifyCard() {
  const verify = useVerifySeeker()
  return (
    <Card style={{ gap: 10, borderWidth: 1.5, borderColor: C.sun }}>
      <T v="title" style={{ fontSize: 26 }}>
        Prove you're on a Seeker
      </T>
      <T v="caption">
        Sign once. We check your wallet holds the Seeker Genesis Token and note it on Solana. One phone, one pilot, so nobody floods the sky
        with spare wallets.
      </T>
      <Button kind="sun" label="Verify my Seeker" busy={verify.isPending} onPress={() => verify.mutate()} />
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
      <Card style={{ gap: 8 }}>
        <T v="label">Your trading so far, by CoinGecko</T>
        {p ? (
          <>
            <T v="display" adjustsFontSizeToFit numberOfLines={1} style={{ color: tone(total) }}>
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
      </Card>

      {global ? (
        <Card style={{ gap: 10 }}>
          <T v="title">{global.name}</T>
          <T v="caption">
            {global.memberCount} pilots · {Number(global.prize).toLocaleString()} SKR pot · {timeLeft(global.endsAt)}. Your altitude starts at $0
            the moment you join.
          </T>
          <Button label={verified ? 'Take off this week' : 'Verify your Seeker to join'} disabled={!verified} busy={join.isPending} onPress={() => join.mutate(global)} />
          {join.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(join.error.message)}</T> : null}
          <Press onPress={() => router.push('/leagues')} haptic="none" style={{ minHeight: 44, justifyContent: 'center' }}>
            <T v="strong" style={{ textAlign: 'center', fontSize: 15 }}>
              Or fly with friends, no Seeker needed ›
            </T>
          </Press>
          <WalletWait visible={join.isPending} what={`Approve joining ${global.name}`} />
        </Card>
      ) : null}
    </Animated.View>
  )
}
