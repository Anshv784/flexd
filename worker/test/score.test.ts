import { describe, expect, it } from 'vitest'
import type { TokenStat, Trade, WalletPnl } from '../src/coingecko'
import { computeScore, isLongTail, makeBaseline } from '../src/score'

const tok = (address: string, symbol: string, realized: number, unrealized: number, bought = 0): TokenStat => ({
  address,
  name: symbol,
  symbol,
  realized_pnl_usd: String(realized),
  unrealized_pnl_usd: String(unrealized),
  total_buy_usd: String(bought),
  total_sell_usd: '0',
  total_buy_count: 1,
  total_sell_count: 0,
})
const trade = (hash: string, kind: 'buy' | 'sell', token: string, usd: number): Trade => ({
  tx_hash: hash,
  block_timestamp: new Date().toISOString(),
  kind,
  from_token_address: kind === 'buy' ? 'So11111111111111111111111111111111111111112' : token,
  to_token_address: kind === 'buy' ? token : 'So11111111111111111111111111111111111111112',
  volume_in_usd: String(usd),
})

describe('computeScore', () => {
  const before: WalletPnl = { realized: 1000, unrealized: 200, tokens: [tok('A', 'BONK', 800, 200), tok('B', 'WIF', 200, 0)] }
  const base = makeBaseline(before, 0)

  it('scores the change in total PnL since joining, not lifetime PnL', () => {
    const after: WalletPnl = { realized: 1300, unrealized: 150, tokens: [tok('A', 'BONK', 1150, 150), tok('B', 'WIF', 150, 0)] }
    const s = computeScore(base, after, [trade('t1', 'buy', 'A', 500), trade('t2', 'sell', 'A', 800)])
    expect(s.pnlUsd).toBe(250)
    expect(s.best?.symbol).toBe('BONK')
    expect(s.best?.pnlUsd).toBe(300)
    expect(s.worst?.symbol).toBe('WIF')
    expect(s.trades).toBe(2)
    expect(s.volumeUsd).toBe(1300)
    expect(s.roiBps).toBe(5000) // $250 on $500 bought
  })

  it('floors ROI at $10 bought so dust trades cannot post absurd percentages', () => {
    const after: WalletPnl = { ...before, realized: 1005 }
    const s = computeScore(base, after, [trade('t1', 'buy', 'A', 0.5)])
    expect(s.roiBps).toBe(5000) // $5 / $10 floor
  })

  it('counts only filtered tokens in a sector league', () => {
    const after: WalletPnl = { realized: 1300, unrealized: 150, tokens: [tok('A', 'BONK', 1150, 150), tok('B', 'WIF', 150, 0)] }
    const s = computeScore(base, after, [trade('t1', 'buy', 'A', 100), trade('t2', 'buy', 'B', 100)], (a) => a === 'B')
    expect(s.pnlUsd).toBe(-50)
    expect(s.trades).toBe(1)
    expect(s.best).toBeNull()
  })

  it('treats new tokens bought after joining from a zero baseline', () => {
    const after: WalletPnl = { realized: 1000, unrealized: 260, tokens: [...before.tokens, tok('C', 'NEW', 0, 60)] }
    const s = computeScore(base, after, [])
    expect(s.pnlUsd).toBe(60)
    expect(s.best?.symbol).toBe('NEW')
  })

  it('sorts tx hashes so the proof hash is reproducible', () => {
    const s = computeScore(base, before, [trade('zz', 'buy', 'A', 1), trade('aa', 'buy', 'A', 1)])
    expect(s.txHashes).toEqual(['aa', 'zz'])
  })
})

describe('isLongTail', () => {
  it('counts unlisted and launchpad tokens', () => {
    const meta = (id: string | null, launchpad: unknown = null) => ({ address: 'x', name: 'x', symbol: 'x', image_url: null, coingecko_coin_id: id, launchpad_details: launchpad })
    expect(isLongTail(meta(null))).toBe(true)
    expect(isLongTail(meta('bonk'))).toBe(false)
    expect(isLongTail(meta('pump-thing', { graduation_percentage: 100 }))).toBe(true)
    expect(isLongTail(undefined)).toBe(true)
  })
})
