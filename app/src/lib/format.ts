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
  let h = 0
  for (const c of wallet) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return [h % 360, (h >>> 9) % 360] as const
}
