import type { Env } from './config'

const BASE = 'https://pro-api.coingecko.com/api/v3'

export interface TokenStat {
  address: string
  name: string
  symbol: string
  realized_pnl_usd: string | null
  unrealized_pnl_usd: string | null
  total_buy_usd: string | null
  total_sell_usd: string | null
  total_buy_count: number
  total_sell_count: number
}

export interface WalletPnl {
  realized: number
  unrealized: number
  tokens: TokenStat[]
}

export interface Trade {
  tx_hash: string
  block_timestamp: string
  kind: 'buy' | 'sell'
  from_token_address: string
  to_token_address: string
  volume_in_usd: string
  is_anomalous?: boolean
}

export interface TokenMeta {
  address: string
  name: string
  symbol: string
  image_url: string | null
  coingecko_coin_id: string | null
  launchpad_details: unknown
}

export async function cg<T>(env: Env, path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'x-cg-pro-api-key': env.COINGECKO_API_KEY, accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`CoinGecko ${res.status} on ${path.split('?')[0]}: ${(await res.text()).slice(0, 200)}`)
  return res.json() as Promise<T>
}

const num = (v: string | null | undefined) => (v ? Number(v) : 0)

/** Lifetime realized + unrealized PnL on Solana, with per-token stats (up to 400 tokens). */
export async function walletPnl(env: Env, wallet: string): Promise<WalletPnl> {
  type R = { data: { attributes: { total_realized_pnl_usd: string; total_unrealized_pnl_usd: string; token_stats: TokenStat[] } } }
  const first = await cg<R>(env, `/onchain/wallets/${wallet}/pnl?networks=solana&per_page=200`)
  const a = first.data.attributes
  let tokens = a.token_stats ?? []
  if (tokens.length === 200) {
    const second = await cg<R>(env, `/onchain/wallets/${wallet}/pnl?networks=solana&per_page=200&page=2`).catch(() => null)
    tokens = tokens.concat(second?.data.attributes.token_stats ?? [])
  }
  return { realized: num(a.total_realized_pnl_usd), unrealized: num(a.total_unrealized_pnl_usd), tokens }
}

/** Trades since `since` (unix seconds), newest first, anomalous trades dropped. */
export async function walletTrades(env: Env, wallet: string, since: number, max = 500): Promise<Trade[]> {
  type R = { data: { attributes: Trade }[]; meta?: { next_cursor?: string | null } }
  const out: Trade[] = []
  let cursor: string | null | undefined
  do {
    const q = `trading_period=7d&per_page=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`
    const page = await cg<R>(env, `/onchain/networks/solana/wallets/${wallet}/trades?${q}`)
    for (const row of page.data ?? []) {
      const t = row.attributes
      if (Date.parse(t.block_timestamp) / 1000 < since) return out
      if (!t.is_anomalous) out.push(t)
    }
    cursor = page.meta?.next_cursor
  } while (cursor && out.length < max)
  return out
}

/** Token metadata for up to 30 addresses per call, cached in KV for a day. */
export async function tokenMeta(env: Env, addresses: string[]): Promise<Map<string, TokenMeta>> {
  const out = new Map<string, TokenMeta>()
  const missing: string[] = []
  await Promise.all(
    [...new Set(addresses)].map(async (a) => {
      const hit = await env.FLEXD.get<TokenMeta>(`tok:${a}`, 'json')
      if (hit) out.set(a, hit)
      else missing.push(a)
    }),
  )
  for (let i = 0; i < missing.length; i += 30) {
    const batch = missing.slice(i, i + 30)
    type R = { data: { attributes: TokenMeta }[] }
    const res = await cg<R>(env, `/onchain/networks/solana/tokens/multi/${batch.join(',')}`).catch(() => ({ data: [] }) as R)
    for (const row of res.data) {
      const m = row.attributes
      out.set(m.address, m)
      await env.FLEXD.put(`tok:${m.address}`, JSON.stringify(m), { expirationTtl: 86_400 })
    }
  }
  return out
}

/** Latest AI Coin Insight for a listed coin ("why it moved"), cached for an hour. */
export async function coinInsight(env: Env, coinId: string): Promise<{ title: string; description: string } | null> {
  const key = `ins:${coinId}`
  const hit = await env.FLEXD.get<{ title: string; description: string } | false>(key, 'json')
  if (hit !== null) return hit || null
  type R = { title: string; description: string; posted_at: string }[]
  const res = await cg<R>(env, `/insights?coin_id=${encodeURIComponent(coinId)}`).catch(() => [] as R)
  const first = res[0] ? { title: res[0].title, description: res[0].description } : false
  await env.FLEXD.put(key, JSON.stringify(first), { expirationTtl: 3600 })
  return first || null
}
