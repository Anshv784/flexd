import { address, type Address } from '@solana/kit'
import {
  fetchConfig,
  findConfigPda,
  getCreateLeagueInstructionAsync,
  getFundPrizeInstruction,
  getPostScoreInstructionAsync,
  getSettleInstruction,
  LeagueKind,
} from '../../app/anchor/src/client/js/generated'
import { getAddressEncoder, getProgramDerivedAddress } from '@solana/kit'
import { PROGRAM_ID } from './config'
import { coinInsight, tokenMeta, walletPnl, walletTrades } from './coingecko'
import { allLeagues, leagueMembers, rpcFor, scorer, sendAsScorer, type LeagueRow, type MemberRow } from './chain'
import type { Env } from './config'
import { computeScore, isLongTail, makeBaseline, sha256, toHex, type Baseline, type Score } from './score'

export interface Snapshot {
  pnlUsd: number
  roiBps: number
  volumeUsd: number
  trades: number
  best: Score['best']
  worst: Score['worst']
  why: { title: string; description: string } | null
  dataHash: string
  updatedAt: number
  postedTx: string | null
  history: [number, number][]
}

export const LONG_TAIL = 'long-tail'
const baseKey = (league: string, wallet: string) => `base:${league}:${wallet}`
export const snapKey = (league: string, wallet: string) => `snap:${league}:${wallet}`

/** Scores one member from CoinGecko data and writes the result on-chain. */
export async function scoreMember(env: Env, league: LeagueRow, member: MemberRow, post = true): Promise<Snapshot> {
  const wallet = member.wallet
  const pnl = await walletPnl(env, wallet)
  let base = await env.FLEXD.get<Baseline>(baseKey(league.address, wallet), 'json')
  if (!base) {
    base = makeBaseline(pnl, Number(member.joinedAt))
    await env.FLEXD.put(baseKey(league.address, wallet), JSON.stringify(base))
  }
  const since = Math.max(base.at, Number(league.startsAt))
  const trades = await walletTrades(env, wallet, since)

  let filter: ((a: string) => boolean) | undefined
  if (league.sector === LONG_TAIL) {
    const metas = await tokenMeta(env, pnl.tokens.map((t) => t.address).slice(0, 120))
    filter = (a) => isLongTail(metas.get(a))
  }
  const score = computeScore(base, pnl, trades, filter)

  // "Why it moved": CoinGecko AI Coin Insights for the best performer, when it is a listed coin.
  let why: Snapshot['why'] = null
  if (score.best) {
    const meta = (await tokenMeta(env, [score.best.address])).get(score.best.address)
    if (meta?.coingecko_coin_id) why = await coinInsight(env, meta.coingecko_coin_id)
  }

  const hash = await sha256(score.txHashes.join(','))
  const prev = await env.FLEXD.get<Snapshot>(snapKey(league.address, wallet), 'json')
  const now = Math.floor(Date.now() / 1000)
  const history = [...(prev?.history ?? []), [now, Math.round(score.pnlUsd * 100) / 100] as [number, number]].slice(-96)

  let postedTx: string | null = prev?.postedTx ?? null
  const cents = BigInt(Math.round(score.pnlUsd * 100))
  if (post && !league.settled && (cents !== member.pnlCents || score.trades !== member.trades)) {
    const ix = await getPostScoreInstructionAsync({
      scorer: await scorer(env),
      league: league.address,
      member: member.address,
      pnlCents: cents,
      roiBps: BigInt(score.roiBps),
      volumeCents: BigInt(Math.round(score.volumeUsd * 100)),
      trades: score.trades,
      dataHash: hash,
    })
    postedTx = await sendAsScorer(env, [ix])
  }

  const snap: Snapshot = {
    pnlUsd: score.pnlUsd,
    roiBps: score.roiBps,
    volumeUsd: score.volumeUsd,
    trades: score.trades,
    best: score.best,
    worst: score.worst,
    why,
    dataHash: toHex(hash),
    updatedAt: now,
    postedTx,
    history,
  }
  await env.FLEXD.put(snapKey(league.address, wallet), JSON.stringify(snap))
  await env.FLEXD.put(`txs:${league.address}:${wallet}`, JSON.stringify(score.txHashes))
  return snap
}

/**
 * Cron: walk members round-robin (a few per run to stay inside Worker limits),
 * and settle leagues whose week is over.
 */
export async function runScoring(env: Env, budget = 6) {
  const rpc = rpcFor(env.DEVNET_RPC)
  const leagues = (await allLeagues(rpc)).filter((l) => !l.settled)
  const now = BigInt(Math.floor(Date.now() / 1000))
  const log: string[] = []

  for (const league of leagues) {
    if (now >= league.endsAt) {
      log.push(await settleLeague(env, league).catch((e: Error) => `settle ${league.id} failed: ${e.message}`))
    }
  }

  log.push(...(await rollWeek(env, leagues, now).catch((e: Error) => [`roll failed: ${e.message}`])))

  const queue: { league: LeagueRow; member: MemberRow }[] = []
  for (const league of leagues.filter((l) => now < l.endsAt)) {
    for (const member of await leagueMembers(rpc, league.address)) queue.push({ league, member })
  }
  if (!queue.length) return log
  const cursor = Number((await env.FLEXD.get('cursor')) ?? 0) % queue.length
  for (let i = 0; i < Math.min(budget, queue.length); i++) {
    const { league, member } = queue[(cursor + i) % queue.length]
    try {
      const s = await scoreMember(env, league, member)
      log.push(`scored ${member.wallet.slice(0, 4)} in ${league.name}: $${s.pnlUsd.toFixed(2)}`)
    } catch (e) {
      log.push(`score ${member.wallet.slice(0, 4)} failed: ${(e as Error).message}`)
    }
  }
  await env.FLEXD.put('cursor', String((cursor + budget) % queue.length))
  return log
}

export async function settleLeague(env: Env, league: LeagueRow): Promise<string> {
  const rpc = rpcFor(env.DEVNET_RPC)
  const members = (await leagueMembers(rpc, league.address)).sort((a, b) => Number(b.pnlCents - a.pnlCents))
  const board = members.map((m, i) => ({ rank: i + 1, wallet: m.wallet, pnlCents: m.pnlCents.toString(), dataHash: toHex(new Uint8Array(m.dataHash)) }))
  const resultsHash = await sha256(JSON.stringify(board))
  const [config] = await findConfigPda()
  const ix = getSettleInstruction({
    scorer: await scorer(env),
    config,
    league: league.address,
    vault: league.vault,
    resultsHash,
  })
  const winners = members.slice(0, 3).map((m) => ({ address: m.address as Address, role: 0 as const }))
  const sig = await sendAsScorer(env, [{ ...ix, accounts: [...ix.accounts, ...winners] }])
  await env.FLEXD.put(`results:${league.address}`, JSON.stringify({ board, resultsHash: toHex(resultsHash), tx: sig }))
  return `settled ${league.name} (${sig.slice(0, 8)})`
}

/** Monday 00:00 UTC of the current week, and the Monday after. */
export function weekWindow(nowSec: number) {
  const d = new Date(nowSec * 1000)
  const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000
  const start = day - ((d.getUTCDay() + 6) % 7) * 86400
  return { start: BigInt(start), end: BigInt(start + 7 * 86400) }
}

const WEEKLY = [
  { name: 'Global Weekly', kind: LeagueKind.Global, sector: '', pot: 10_000n },
  { name: 'Long Tail League', kind: LeagueKind.Sector, sector: LONG_TAIL, pot: 5_000n },
] as const

/** Opens this week's Global and Long Tail leagues when none is running, and funds their pots. */
async function rollWeek(env: Env, open: LeagueRow[], now: bigint): Promise<string[]> {
  const log: string[] = []
  const rpc = rpcFor(env.DEVNET_RPC)
  const { start, end } = weekWindow(Number(now))
  const signer = await scorer(env)
  const [configAddress] = await findConfigPda()
  for (const w of WEEKLY) {
    const running = open.some((l) => l.kind === w.kind && l.sector === w.sector && l.endsAt > now)
    if (running) continue
    const config = await fetchConfig(rpc, configAddress)
    const id = config.data.leagueCount
    const idBytes = new Uint8Array(8)
    new DataView(idBytes.buffer).setBigUint64(0, id, true)
    const [league] = await getProgramDerivedAddress({ programAddress: address(PROGRAM_ID), seeds: ['league', idBytes] })
    const mint = address(env.PRIZE_MINT)
    const create = await getCreateLeagueInstructionAsync({
      creator: signer,
      league,
      prizeMint: mint,
      kind: w.kind,
      name: w.name,
      sector: w.sector,
      startsAt: start,
      endsAt: end,
      requiresSeeker: true,
    })
    const [vault] = await getProgramDerivedAddress({
      programAddress: address('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'),
      seeds: [bytes(league), bytes('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'), bytes(mint)],
    })
    const [funderToken] = await getProgramDerivedAddress({
      programAddress: address('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'),
      seeds: [bytes(signer.address), bytes('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'), bytes(mint)],
    })
    const fund = getFundPrizeInstruction({ funder: signer, league, prizeMint: mint, funderToken, vault, amount: w.pot * 1_000_000n })
    const sig = await sendAsScorer(env, [create, fund])
    log.push(`opened ${w.name} #${id} (${sig.slice(0, 8)})`)
  }
  return log
}

const bytes = (a: string) => getAddressEncoder().encode(address(a))

export { address }
