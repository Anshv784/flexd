/**
 * Sample data for design review on an emulator with no wallet. Only active when the
 * app is built with EXPO_PUBLIC_DEMO=1; release builds never take this path.
 */
import type { Entry, League, Me, Preview, Receipt, Row } from './api'

export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1'
export const DEMO_WALLET = '3sroGUjeAAtMDFw4GNPH9y9uqnBNvc4QpLBxzpzmhsPB'

const now = Math.floor(Date.now() / 1000)
const d = new Date()
const monday = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)) / 1000)

const league = (id: number, name: string, kind: League['kind'], sector: string, members: number, prize: string, extra: Partial<League> = {}): League => ({
  id,
  address: `Lg${id}demo11111111111111111111111111111111111`.slice(0, 44),
  name,
  kind,
  sector,
  creator: DEMO_WALLET,
  startsAt: monday,
  endsAt: monday + 7 * 86400,
  memberCount: members,
  requiresSeeker: kind !== 'friends',
  settled: false,
  prizeMint: 'qB3dgngTWRnyPM5rA5123hJK33bjhiQdgQcSFdRuqMy',
  prize,
  winners: [],
  payouts: ['0', '0', '0'],
  claimed: [false, false, false],
  ...extra,
})

const LEAGUES = [
  league(0, 'Global Weekly', 'global', '', 41, '10000'),
  league(1, 'Long Tail League', 'sector', 'long-tail', 17, '5000'),
  league(7, 'Trench Boys', 'friends', '', 6, '0'),
]

const PEOPLE: [string, string | null, number, number, string][] = [
  ['9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin', 'trenchlord.sol', 4812.2, 3840, 'WIF'],
  ['7Np41oeYqPefeNQEHSv1UDhYrehxin3NStELsSKCT4K2', 'gm.sol', 2311.05, 1790, 'POPCAT'],
  ['HN7cABqLq46Es1jh92dQQisAq662SmxELLLsHHe4YWrH', null, 1640.4, 1220, 'BONK'],
  [DEMO_WALLET, 'ansh.sol', 1185.6, 940, 'JUP'],
  ['5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1', 'degen.sol', 702.13, 510, 'MEW'],
  ['CKfatsPMUf8SkiURsDXs7eK6GWb4Jsd6UDbs7twMCWxo', null, 211.9, 180, 'PYTH'],
  ['2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S', 'slowbuild.sol', -88.4, -70, 'RAY'],
  ['GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ', null, -412.77, -330, 'BOME'],
  ['4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T', 'paperhands.sol', -1203.77, -1210, 'SAMO'],
]

const history = (end: number): [number, number][] =>
  Array.from({ length: 24 }, (_, i) => {
    const k = i / 23
    return [monday + k * (now - monday), end * k + Math.sin(i * 1.3) * Math.abs(end) * 0.18 * (1 - k)]
  })

const tok = (symbol: string, pnlUsd: number) => ({ symbol, address: symbol, pnlUsd })

const board = (n = PEOPLE.length): Row[] =>
  PEOPLE.slice(0, n).map(([wallet, name, pnl, roi, best], i) => ({
    rank: i + 1,
    wallet,
    name,
    pnlUsd: pnl,
    roiBps: roi,
    volumeUsd: Math.abs(pnl) * 9,
    trades: 8 + ((i * 7) % 30),
    updatedAt: now - 300,
    dataHash: '9f2c41d0b7e3aa18c56e0f4b2d9917c3e8a04b6f1d2275c9e0ab3f8812d4c7e1',
    best: tok(best, Math.abs(pnl) * 0.7),
    history: history(pnl),
  }))

const snapshot = {
  pnlUsd: 1185.6,
  roiBps: 940,
  volumeUsd: 12_400,
  trades: 23,
  best: tok('JUP', 902.4),
  worst: tok('BOME', -214.1),
  why: {
    title: 'Jupiter rallies on record perps volume',
    description: 'JUP climbed after Jupiter posted its highest weekly perpetuals volume, with the DAO vote on buybacks drawing attention.',
  },
  dataHash: '9f2c41d0b7e3aa18c56e0f4b2d9917c3e8a04b6f1d2275c9e0ab3f8812d4c7e1',
  updatedAt: now - 240,
  postedTx: null,
  history: history(1185.6),
}

const entry = (l: League, rank: number, of: number, pnl: number, gap: number): Entry => ({
  league: l,
  rank,
  of,
  pnlUsd: pnl,
  roiBps: Math.round((pnl / 12_600) * 10_000),
  trades: 23,
  gapToNext: gap,
  snapshot: { ...snapshot, pnlUsd: pnl, history: history(pnl) },
})

const ME: Me = {
  wallet: DEMO_WALLET,
  name: 'ansh.sol',
  seekerVerified: true,
  sgtMint: 'GT2zuHVaZQYZSyQMgJPLzvkmyztfyXg2NJunqFp4p3A4',
  entries: [entry(LEAGUES[0], 4, 41, 1185.6, 454.8), entry(LEAGUES[2], 2, 6, 1185.6, 1125.45)],
}

const PREVIEW: Preview = {
  wallet: DEMO_WALLET,
  name: 'ansh.sol',
  realizedUsd: 8120.4,
  unrealizedUsd: 1460.2,
  tokensTraded: 64,
  trades7d: 23,
  volume7dUsd: 12_400,
  best: [tok('JUP', 902.4)],
  worst: [tok('BOME', -214.1)],
}

export async function demoApi<T>(path: string): Promise<T> {
  await new Promise((r) => setTimeout(r, 350))
  const leagueMatch = path.match(/^\/api\/leagues\/(\d+)/)
  const receiptMatch = path.match(/^\/api\/receipt\/(\d+)\/(\w+)/)
  if (path === '/api/leagues') return LEAGUES as T
  if (leagueMatch) {
    const l = LEAGUES.find((x) => x.id === Number(leagueMatch[1])) ?? LEAGUES[0]
    return { league: l, board: board(l.kind === 'friends' ? 6 : 9) } as T
  }
  if (path.startsWith('/api/me/')) return ME as T
  if (path.startsWith('/api/preview/')) return PREVIEW as T
  if (receiptMatch) {
    const l = LEAGUES.find((x) => x.id === Number(receiptMatch[1])) ?? LEAGUES[0]
    const r = board().find((x) => x.wallet === receiptMatch[2]) ?? board()[3]
    const receipt: Receipt = {
      league: l,
      wallet: r.wallet,
      member: 'Mbr1demo1111111111111111111111111111111111',
      name: r.name ?? `${r.wallet.slice(0, 4)}…${r.wallet.slice(-4)}`,
      seeker: true,
      rank: r.rank,
      of: l.memberCount,
      pnlUsd: r.pnlUsd,
      roiBps: r.roiBps,
      volumeUsd: r.volumeUsd,
      trades: r.trades,
      dataHash: r.dataHash,
      txHashes: Array.from({ length: r.trades }, (_, i) => `${i}xTr${r.wallet.slice(0, 30)}${i}demo`),
      snapshot: { ...snapshot, pnlUsd: r.pnlUsd, best: r.best },
      cardUrl: '',
      blinkUrl: `https://flexd.anshverma.tech/r/${l.id}/${r.wallet}`,
    }
    return receipt as T
  }
  return {} as T
}
