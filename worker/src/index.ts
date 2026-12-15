import { Hono } from 'hono'
import { cors } from 'hono/cors'
import {
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createNoopSigner,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit'
import { getJoinLeagueInstruction, getJoinLeagueInstructionAsync } from '../../app/anchor/src/client/js/generated'
import { esc, receiptCard, money } from './card'
import {
  allLeagues,
  fetchPlayerRow,
  leagueMembers,
  leaguePda,
  memberPda,
  rpcFor,
  walletMemberships,
  type LeagueRow,
} from './chain'
import type { Env } from './config'
import { short, solName } from './names'
import { walletPnl, walletTrades } from './coingecko'
import { tokenPnl } from './score'
import { runScoring, scoreMember, snapKey, type Snapshot } from './scoring'
import { issueNonce, SIWS_DOMAIN, SIWS_STATEMENT, verifySeeker, type SignInBody } from './seeker'

const app = new Hono<{ Bindings: Env }>()

// Solana Actions spec: every action route must answer CORS preflight and carry these headers.
const ACTION_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids',
  'Access-Control-Expose-Headers': 'X-Action-Version, X-Blockchain-Ids',
  'X-Action-Version': '2.4',
  'X-Blockchain-Ids': 'solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1',
}
app.use('*', cors())

const kindName = (k: number) => ['global', 'friends', 'sector'][k] ?? 'global'

function leagueJson(l: LeagueRow, prize: string) {
  return {
    id: Number(l.id),
    address: l.address,
    name: l.name,
    kind: kindName(l.kind),
    sector: l.sector,
    creator: l.creator,
    startsAt: Number(l.startsAt),
    endsAt: Number(l.endsAt),
    memberCount: l.memberCount,
    requiresSeeker: l.requiresSeeker,
    settled: l.settled,
    prizeMint: l.prizeMint,
    prize,
    winners: l.winners,
    payouts: l.payouts.map(String),
    claimed: l.claimed,
  }
}

async function vaultBalance(env: Env, l: LeagueRow) {
  const res = await rpcFor(env.DEVNET_RPC).getTokenAccountBalance(l.vault).send().catch(() => null)
  return res?.value.uiAmountString ?? '0'
}

async function board(env: Env, l: LeagueRow) {
  const members = await leagueMembers(rpcFor(env.DEVNET_RPC), l.address)
  members.sort((a, b) => Number(b.pnlCents - a.pnlCents))
  return Promise.all(
    members.map(async (m, i) => {
      const snap = await env.FLEXD.get<Snapshot>(snapKey(l.address, m.wallet), 'json')
      return {
        rank: i + 1,
        wallet: m.wallet,
        name: await solName(env, m.wallet),
        pnlUsd: Number(m.pnlCents) / 100,
        roiBps: Number(m.roiBps),
        volumeUsd: Number(m.volumeCents) / 100,
        trades: m.trades,
        updatedAt: Number(m.updatedAt),
        dataHash: [...m.dataHash].map((b) => b.toString(16).padStart(2, '0')).join(''),
        best: snap?.best ?? null,
        history: snap?.history?.slice(-24) ?? [],
      }
    }),
  )
}

async function leagueById(env: Env, id: string) {
  const all = await allLeagues(rpcFor(env.DEVNET_RPC))
  return all.find((l) => String(l.id) === id || l.address === id) ?? null
}

app.get('/', (c) => c.json({ name: 'flexd', ok: true }))

app.get('/api/leagues', async (c) => {
  const leagues = await allLeagues(rpcFor(c.env.DEVNET_RPC))
  const wallet = c.req.query('wallet')
  const visible = leagues.filter((l) => l.kind !== 1 || (wallet && l.creator === wallet) || !wallet)
  return c.json(await Promise.all(visible.map(async (l) => leagueJson(l, await vaultBalance(c.env, l)))))
})

app.get('/api/leagues/:id', async (c) => {
  const l = await leagueById(c.env, c.req.param('id'))
  if (!l) return c.json({ error: 'League not found' }, 404)
  const results = l.settled ? await c.env.FLEXD.get(`results:${l.address}`, 'json') : null
  return c.json({ league: leagueJson(l, await vaultBalance(c.env, l)), board: await board(c.env, l), results })
})

/** Everything the home screen needs for one wallet. Rescores stale entries in the background. */
app.get('/api/me/:wallet', async (c) => {
  const wallet = address(c.req.param('wallet'))
  const rpc = rpcFor(c.env.DEVNET_RPC)
  const [player, memberships, leagues, name] = await Promise.all([
    fetchPlayerRow(rpc, wallet),
    walletMemberships(rpc, wallet),
    allLeagues(rpc),
    solName(c.env, wallet),
  ])
  const now = Math.floor(Date.now() / 1000)
  const entries = await Promise.all(
    memberships.map(async (m) => {
      const l = leagues.find((x) => x.address === m.league)!
      const members = await leagueMembers(rpc, l.address)
      members.sort((a, b) => Number(b.pnlCents - a.pnlCents))
      const rank = members.findIndex((x) => x.wallet === wallet) + 1
      const snap = await c.env.FLEXD.get<Snapshot>(snapKey(l.address, wallet), 'json')
      if (!l.settled && (!snap || now - snap.updatedAt > 300)) {
        c.executionCtx.waitUntil(scoreMember(c.env, l, m).catch(() => undefined))
      }
      const ahead = rank > 1 ? members[rank - 2] : null
      return {
        league: leagueJson(l, await vaultBalance(c.env, l)),
        rank,
        of: members.length,
        pnlUsd: Number(m.pnlCents) / 100,
        roiBps: Number(m.roiBps),
        trades: m.trades,
        gapToNext: ahead ? Number(ahead.pnlCents - m.pnlCents) / 100 : 0,
        snapshot: snap,
      }
    }),
  )
  return c.json({
    wallet,
    name,
    seekerVerified: Boolean(player?.seekerVerified),
    sgtMint: player?.seekerVerified ? player.sgtMint : null,
    entries,
  })
})

/** Pre-join snapshot from CoinGecko: lifetime PnL, last 7 days of trading, best and worst tokens. */
app.get('/api/preview/:wallet', async (c) => {
  const wallet = c.req.param('wallet')
  const cacheKey = `prev:${wallet}`
  const hit = await c.env.FLEXD.get(cacheKey, 'json')
  if (hit) return c.json(hit)
  const since = Math.floor(Date.now() / 1000) - 7 * 86400
  const [pnl, trades, name] = await Promise.all([walletPnl(c.env, wallet), walletTrades(c.env, wallet, since, 300), solName(c.env, wallet)])
  const ranked = pnl.tokens
    .map((t) => ({ symbol: t.symbol, address: t.address, pnlUsd: tokenPnl(t) }))
    .sort((a, b) => b.pnlUsd - a.pnlUsd)
  const out = {
    wallet,
    name,
    realizedUsd: pnl.realized,
    unrealizedUsd: pnl.unrealized,
    tokensTraded: pnl.tokens.length,
    trades7d: trades.length,
    volume7dUsd: trades.reduce((s, t) => s + Number(t.volume_in_usd || 0), 0),
    best: ranked.slice(0, 3),
    worst: ranked.slice(-3).reverse().filter((t) => t.pnlUsd < 0),
  }
  await c.env.FLEXD.put(cacheKey, JSON.stringify(out), { expirationTtl: 600 })
  return c.json(out)
})

app.post('/api/refresh', async (c) => {
  const { league: id, wallet } = await c.req.json<{ league: string; wallet: string }>()
  const limitKey = `rl:${id}:${wallet}`
  if (await c.env.FLEXD.get(limitKey)) return c.json({ error: 'Refreshed under a minute ago' }, 429)
  await c.env.FLEXD.put(limitKey, '1', { expirationTtl: 60 })
  const l = await leagueById(c.env, id)
  if (!l) return c.json({ error: 'League not found' }, 404)
  const m = (await leagueMembers(rpcFor(c.env.DEVNET_RPC), l.address)).find((x) => x.wallet === wallet)
  if (!m) return c.json({ error: 'Not a member' }, 404)
  return c.json(await scoreMember(c.env, l, m))
})

app.get('/api/siws/nonce', async (c) =>
  c.json({ nonce: await issueNonce(c.env), domain: SIWS_DOMAIN, statement: SIWS_STATEMENT, uri: `https://${SIWS_DOMAIN}` }),
)

app.post('/api/siws/verify', async (c) => {
  try {
    return c.json(await verifySeeker(c.env, await c.req.json<SignInBody>()))
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400)
  }
})

async function receiptData(env: Env, leagueId: string, wallet: string) {
  const l = await leagueById(env, leagueId)
  if (!l) return null
  const rpc = rpcFor(env.DEVNET_RPC)
  const members = await leagueMembers(rpc, l.address)
  members.sort((a, b) => Number(b.pnlCents - a.pnlCents))
  const idx = members.findIndex((m) => m.wallet === wallet)
  if (idx < 0) return null
  const m = members[idx]
  const [snap, player, name] = await Promise.all([
    env.FLEXD.get<Snapshot>(snapKey(l.address, wallet), 'json'),
    fetchPlayerRow(rpc, address(wallet)),
    solName(env, wallet),
  ])
  return {
    league: l,
    member: m,
    rank: idx + 1,
    of: members.length,
    name: name ?? short(wallet),
    seeker: Boolean(player?.seekerVerified),
    snap,
    hash: [...m.dataHash].map((b) => b.toString(16).padStart(2, '0')).join(''),
  }
}

app.get('/api/receipt/:league/:wallet', async (c) => {
  const r = await receiptData(c.env, c.req.param('league'), c.req.param('wallet'))
  if (!r) return c.json({ error: 'No receipt' }, 404)
  const txs = await c.env.FLEXD.get<string[]>(`txs:${r.league.address}:${r.member.wallet}`, 'json')
  return c.json({
    league: leagueJson(r.league, await vaultBalance(c.env, r.league)),
    wallet: r.member.wallet,
    member: r.member.address,
    name: r.name,
    seeker: r.seeker,
    rank: r.rank,
    of: r.of,
    pnlUsd: Number(r.member.pnlCents) / 100,
    roiBps: Number(r.member.roiBps),
    volumeUsd: Number(r.member.volumeCents) / 100,
    trades: r.member.trades,
    dataHash: r.hash,
    txHashes: txs ?? [],
    snapshot: r.snap,
    cardUrl: `${c.env.PUBLIC_URL}/api/card/${r.league.id}/${r.member.wallet}.png`,
    blinkUrl: `${c.env.PUBLIC_URL}/r/${r.league.id}/${r.member.wallet}`,
  })
})

app.get('/api/card/:league/:file', async (c) => {
  const wallet = c.req.param('file').replace(/\.png$/, '')
  const r = await receiptData(c.env, c.req.param('league'), wallet)
  if (!r) return c.text('not found', 404)
  return receiptCard({
    name: r.name,
    league: r.league.name,
    rank: r.rank,
    of: r.of,
    pnlUsd: Number(r.member.pnlCents) / 100,
    roiBps: Number(r.member.roiBps),
    trades: r.member.trades,
    best: r.snap?.best?.symbol ?? null,
    seeker: r.seeker,
    hash: r.hash,
  })
})

// ---------- Solana Actions / Blinks ----------

app.get('/actions.json', (c) =>
  c.json({ rules: [{ pathPattern: '/r/**', apiPath: '/api/actions/r/**' }, { pathPattern: '/api/actions/**', apiPath: '/api/actions/**' }] }, 200, ACTION_HEADERS),
)
app.options('/api/actions/*', (c) => c.body(null, 204, ACTION_HEADERS))
app.options('/actions.json', (c) => c.body(null, 204, ACTION_HEADERS))

app.get('/api/actions/r/:league/:wallet', async (c) => {
  const r = await receiptData(c.env, c.req.param('league'), c.req.param('wallet'))
  if (!r) return c.json({ message: 'Receipt not found' }, 404, ACTION_HEADERS)
  const pnl = money(Number(r.member.pnlCents) / 100)
  return c.json(
    {
      type: 'action',
      icon: `${c.env.PUBLIC_URL}/api/card/${r.league.id}/${r.member.wallet}.png`,
      title: `${r.name} is ${pnl} in ${r.league.name}`,
      description: `Rank #${r.rank} of ${r.of}. Scored from CoinGecko on-chain PnL, posted to Solana with proof hash ${r.hash.slice(0, 12)}… ${r.seeker ? 'Verified Seeker owner.' : ''} Think you trade better? Join the league.`,
      label: 'Join league',
      links: {
        actions: [{ type: 'transaction', label: `Join ${r.league.name}`, href: `/api/actions/join/${r.league.id}` }],
      },
    },
    200,
    ACTION_HEADERS,
  )
})

app.post('/api/actions/join/:league', async (c) => {
  const { account } = await c.req.json<{ account: string }>()
  const l = await leagueById(c.env, c.req.param('league'))
  if (!l) return c.json({ message: 'League not found' }, 404, ACTION_HEADERS)
  const rpc = rpcFor(c.env.DEVNET_RPC)
  const wallet = address(account)
  if (l.requiresSeeker) {
    const p = await fetchPlayerRow(rpc, wallet)
    if (!p?.seekerVerified) return c.json({ message: 'This league is for Seeker owners. Verify in the Flexd app first.' }, 400, ACTION_HEADERS)
  }
  const signer = createNoopSigner(wallet)
  const ix = l.requiresSeeker
    ? await getJoinLeagueInstructionAsync({ wallet: signer, league: l.address })
    : getJoinLeagueInstruction({ wallet: signer, league: l.address, member: await memberPda(l.address, wallet) })
  const { value: blockhash } = await rpc.getLatestBlockhash().send()
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstructions([ix], m),
  )
  return c.json(
    { type: 'transaction', transaction: getBase64EncodedWireTransaction(compileTransaction(message)), message: `You're in ${l.name}. Open Flexd to watch the board.` },
    200,
    ACTION_HEADERS,
  )
})

/** Shared look for the web pages behind links. Callers escape anything that came from a user. */
const page = (title: string, head: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><link rel="icon" href="/icon.png">${head}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Archivo:wght@400;600&display=swap">
<style>body{margin:0;min-height:100vh;box-sizing:border-box;background:#F3F0E8;color:#111;font:17px/1.5 Archivo,system-ui;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;text-align:center}main{background:#FAF8F2;border:2px solid #111;border-radius:8px;padding:32px 28px;max-width:420px;width:100%;box-sizing:border-box}h1{font:400 46px/1.05 Anton,Impact,sans-serif;text-transform:uppercase;margin:12px 0}img{max-width:100%}img.card{width:720px;border:2px solid #111;border-radius:8px}a.b{display:block;box-sizing:border-box;background:#E8361C;color:#fff;padding:16px 24px;border-radius:6px;text-decoration:none;font:400 22px Anton,Impact,sans-serif;text-transform:uppercase;letter-spacing:.5px}small{color:#55524B;overflow-wrap:anywhere}</style></head>
<body>${body}</body></html>`

/** Invite link. Opens the app when it is installed, and explains the league when it is not. */
app.get('/l/:id', async (c) => {
  const l = await leagueById(c.env, c.req.param('id'))
  if (!l) return c.html(page('League not found', '', '<main><h1>League not found</h1><p>Ask your friend to send the link again.</p></main>'), 404)
  const name = esc(l.name)
  const pilots = `${l.memberCount} ${l.memberCount === 1 ? 'player' : 'players'}`
  return c.html(
    page(
      `${name} on Flexd`,
      `<meta property="og:title" content="Join ${name} on Flexd"><meta property="og:description" content="A trading league scored from real Solana trades. Proof, not screenshots."><meta property="og:image" content="${c.env.PUBLIC_URL}/icon.png">`,
      `<main><img src="/icon.png" width="88" height="88" style="border-radius:22px" alt=""><h1>${name}</h1><p>${pilots} · ${l.settled ? 'finished' : 'open now'}<br>${l.requiresSeeker ? 'For verified Seeker owners.' : 'Anyone can join. No Seeker needed.'}</p><a class="b" href="intent://league/${l.id}#Intent;scheme=flexd;package=tech.anshverma.flexd;end">Open in Flexd</a><p><small>You need the Flexd app on an Android phone.</small></p></main>`,
    ),
  )
})

/** Share link: an HTML page with the card as its preview, and a Blink for wallets that support them. */
app.get('/r/:league/:wallet', async (c) => {
  const r = await receiptData(c.env, c.req.param('league'), c.req.param('wallet'))
  if (!r) return c.text('Receipt not found', 404)
  const card = `${c.env.PUBLIC_URL}/api/card/${r.league.id}/${r.member.wallet}.png`
  const title = esc(`${r.name}: ${money(Number(r.member.pnlCents) / 100)} in ${r.league.name}`)
  const action = `solana-action:${c.env.PUBLIC_URL}/api/actions/r/${r.league.id}/${r.member.wallet}`
  const join = r.league.settled ? '' : `<a class="b" href="https://dial.to/?action=${encodeURIComponent(action)}">Join this league</a>`
  return c.html(
    page(
      title,
      `<meta property="og:title" content="${title}"><meta property="og:image" content="${card}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${card}">`,
      `<img class="card" src="${card}" alt="${title}">${join}<small>Proof hash ${r.hash}<br>Data by CoinGecko API</small>`,
    ),
  )
})

// Manual trigger for the scoring loop (also runs on cron).
app.post('/api/admin/run', async (c) => {
  if (c.req.header('authorization') !== `Bearer ${c.env.SCORER_SECRET.slice(0, 24)}`) return c.text('no', 401)
  return c.json(await runScoring(c.env, 10))
})

export default {
  fetch: app.fetch,
  async scheduled(_: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runScoring(env).then((log) => console.log(log.join('\n'))))
  },
}

export { leaguePda }
