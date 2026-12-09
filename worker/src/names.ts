import type { Env } from './config'

/** Favourite .sol name for a wallet via the SNS SDK proxy, cached for a day. */
export async function solName(env: Env, wallet: string): Promise<string | null> {
  const key = `sns:${wallet}`
  const hit = await env.FLEXD.get(key)
  if (hit !== null) return hit || null
  const res = await fetch(`https://sdk-proxy.sns.id/favorite-domain/${wallet}`).catch(() => null)
  const body = res?.ok ? ((await res.json()) as { s: string; result?: { reverse?: string; stale?: boolean } }) : null
  const name = body?.s === 'ok' && body.result?.reverse && !body.result.stale ? `${body.result.reverse}.sol` : ''
  await env.FLEXD.put(key, name, { expirationTtl: 86_400 })
  return name || null
}

export const short = (w: string) => `${w.slice(0, 4)}…${w.slice(-4)}`
