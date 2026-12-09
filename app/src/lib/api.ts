import { useQuery } from '@tanstack/react-query'
import { DEMO, demoApi } from './demo'
import { API_URL } from '../constants/config'

export type Kind = 'global' | 'friends' | 'sector'

export interface League {
  id: number
  address: string
  name: string
  kind: Kind
  sector: string
  creator: string
  startsAt: number
  endsAt: number
  memberCount: number
  requiresSeeker: boolean
  settled: boolean
  prizeMint: string
  prize: string
  winners: string[]
  payouts: string[]
  claimed: boolean[]
}

export interface Token {
  symbol: string
  address: string
  pnlUsd: number
}

export interface Snapshot {
  pnlUsd: number
  roiBps: number
  volumeUsd: number
  trades: number
  best: Token | null
  worst: Token | null
  why: { title: string; description: string } | null
  dataHash: string
  updatedAt: number
  postedTx: string | null
  history: [number, number][]
}

export interface Entry {
  league: League
  rank: number
  of: number
  pnlUsd: number
  roiBps: number
  trades: number
  gapToNext: number
  snapshot: Snapshot | null
}

export interface Me {
  wallet: string
  name: string | null
  seekerVerified: boolean
  sgtMint: string | null
  entries: Entry[]
}

export interface Row {
  rank: number
  wallet: string
  name: string | null
  pnlUsd: number
  roiBps: number
  volumeUsd: number
  trades: number
  updatedAt: number
  dataHash: string
  best: Token | null
  history: [number, number][]
}

export interface Preview {
  wallet: string
  name: string | null
  realizedUsd: number
  unrealizedUsd: number
  tokensTraded: number
  trades7d: number
  volume7dUsd: number
  best: Token[]
  worst: Token[]
}

export interface Receipt {
  league: League
  wallet: string
  member: string
  name: string
  seeker: boolean
  rank: number
  of: number
  pnlUsd: number
  roiBps: number
  volumeUsd: number
  trades: number
  dataHash: string
  txHashes: string[]
  snapshot: Snapshot | null
  cardUrl: string
  blinkUrl: string
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (DEMO) return demoApi<T>(path)
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`)
  return body as T
}

export const useMe = (wallet?: string) =>
  useQuery({
    queryKey: ['me', wallet],
    queryFn: () => api<Me>(`/api/me/${wallet}`),
    enabled: !!wallet,
    refetchInterval: 30_000,
  })

export const useLeagues = () =>
  useQuery({ queryKey: ['leagues'], queryFn: () => api<League[]>('/api/leagues'), refetchInterval: 60_000 })

export const useLeague = (id?: string) =>
  useQuery({
    queryKey: ['league', id],
    queryFn: () => api<{ league: League; board: Row[] }>(`/api/leagues/${id}`),
    enabled: !!id,
    refetchInterval: 30_000,
  })

export const usePreview = (wallet?: string) =>
  useQuery({
    queryKey: ['preview', wallet],
    queryFn: () => api<Preview>(`/api/preview/${wallet}`),
    enabled: !!wallet,
    staleTime: 600_000,
  })

export const useReceipt = (league?: string, wallet?: string) =>
  useQuery({
    queryKey: ['receipt', league, wallet],
    queryFn: () => api<Receipt>(`/api/receipt/${league}/${wallet}`),
    enabled: !!league && !!wallet,
  })
