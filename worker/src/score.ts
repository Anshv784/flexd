import type { TokenMeta, TokenStat, Trade, WalletPnl } from './coingecko'

/** What we record when a wallet enters a league; scores are measured from here. */
export interface Baseline {
  at: number
  total: number
  bought: number
  sold: number
  /** Per-token PnL at join time, used by sector leagues. */
  tokens: Record<string, number>
}

export interface Score {
  pnlUsd: number
  roiBps: number
  volumeUsd: number
  trades: number
  best: { symbol: string; address: string; pnlUsd: number } | null
  worst: { symbol: string; address: string; pnlUsd: number } | null
  txHashes: string[]
}

const n = (v: string | null | undefined) => (v ? Number(v) : 0)
export const tokenPnl = (t: TokenStat) => n(t.realized_pnl_usd) + n(t.unrealized_pnl_usd)

/**
 * A token counts for the Long Tail league when it is not one of CoinGecko's
 * listed coins, or it came out of a launchpad.
 */
export function isLongTail(meta: TokenMeta | undefined): boolean {
  if (!meta) return true
  return !meta.coingecko_coin_id || Boolean(meta.launchpad_details)
}

export function makeBaseline(pnl: WalletPnl, at: number): Baseline {
  const tokens: Record<string, number> = {}
  let bought = 0
  let sold = 0
  for (const t of pnl.tokens) {
    tokens[t.address] = tokenPnl(t)
    bought += n(t.total_buy_usd)
    sold += n(t.total_sell_usd)
  }
  return { at, total: pnl.realized + pnl.unrealized, bought, sold, tokens }
}

/**
 * Score = change in (realized + unrealized) PnL since the baseline.
 * ROI divides by what the wallet bought in the window, floored at $10 so a
 * single tiny trade can't post a silly percentage.
 */
export function computeScore(
  base: Baseline,
  pnl: WalletPnl,
  trades: Trade[],
  filter?: (address: string) => boolean,
): Score {
  const SOL = 'So11111111111111111111111111111111111111112'
  const counted = filter ?? (() => true)
  let pnlUsd = 0
  let bought = 0
  let best: Score['best'] = null
  let worst: Score['worst'] = null

  if (!filter) {
    pnlUsd = pnl.realized + pnl.unrealized - base.total
  }
  for (const t of pnl.tokens) {
    if (!counted(t.address)) continue
    const delta = tokenPnl(t) - (base.tokens[t.address] ?? 0)
    if (filter) pnlUsd += delta
    if (Math.abs(delta) >= 0.01) {
      if (!best || delta > best.pnlUsd) best = { symbol: t.symbol, address: t.address, pnlUsd: delta }
      if (!worst || delta < worst.pnlUsd) worst = { symbol: t.symbol, address: t.address, pnlUsd: delta }
    }
  }

  let volumeUsd = 0
  const txHashes: string[] = []
  for (const t of trades) {
    const token = t.kind === 'buy' ? t.to_token_address : t.from_token_address
    if (token === SOL || !counted(token)) continue
    const v = n(t.volume_in_usd)
    volumeUsd += v
    if (t.kind === 'buy') bought += v
    txHashes.push(t.tx_hash)
  }
  txHashes.sort()
  const roiBps = Math.round((pnlUsd / Math.max(bought, 10)) * 10_000)
  if (worst && worst.pnlUsd >= 0) worst = null
  if (best && best.pnlUsd <= 0) best = null
  return { pnlUsd, roiBps, volumeUsd, trades: txHashes.length, best, worst, txHashes }
}

export async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
}

export const toHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
