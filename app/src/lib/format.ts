export function money(v: number, opts: { sign?: boolean } = {}) {
  const sign = opts.sign === false ? '' : v > 0 ? '+' : v < 0 ? '−' : ''
  const a = Math.abs(v)
  const body =
    a >= 1e6
      ? `${(a / 1e6).toFixed(2)}M`
      : a >= 1e4
        ? `${(a / 1e3).toFixed(1)}K`
        : a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${sign}$${body}`
}

export const pct = (bps: number) => `${bps >= 0 ? '+' : '−'}${Math.abs(bps / 100).toFixed(1)}%`
export const short = (w: string) => `${w.slice(0, 4)}…${w.slice(-4)}`
export const displayName = (wallet: string, name?: string | null) => name ?? short(wallet)

export function timeLeft(endsAt: number) {
  const s = endsAt - Math.floor(Date.now() / 1000)
  if (s <= 0) return 'Ended'
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  return d > 0 ? `${d}d ${h}h left` : h > 0 ? `${h}h ${m}m left` : `${m}m left`
}

export function ago(ts: number) {
  const s = Math.floor(Date.now() / 1000) - ts
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

/** Two stable hues from a wallet address, for avatar tiles. */
export function walletHues(wallet: string) {
  let h = 2166136261
  for (const c of wallet) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h = (h ^ (h >>> 15)) >>> 0
  const a = h % 360
  return [a, (a + 30 + ((h >>> 12) % 50)) % 360] as const
}

/** Short money for tight spots: +$4.8K, −$88 */
export function compact(v: number) {
  const sign = v > 0 ? '+' : v < 0 ? '−' : ''
  const a = Math.abs(v)
  const trim = (n: number) => n.toFixed(1).replace(/\.0$/, '')
  const body = a >= 1e6 ? `${trim(a / 1e6)}M` : a >= 1e3 ? `${trim(a / 1e3)}K` : a.toFixed(0)
  return `${sign}$${body}`
}
