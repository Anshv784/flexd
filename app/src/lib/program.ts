import {
  address,
  createNoopSigner,
  getProgramDerivedAddress,
  signature as toSignature,
  type Address,
  type Instruction,
} from '@solana/kit'
import {
  fetchConfig,
  findConfigPda,
  findMemberPda,
  FLEXD_PROGRAM_ADDRESS,
  getClaimInstructionAsync,
  getCreateLeagueInstructionAsync,
  getJoinLeagueInstruction,
  getJoinLeagueInstructionAsync,
  LeagueKind,
} from '@project/anchor'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { AppState } from 'react-native'
import { useSeekerWallet } from '../components/seeker-wallet-provider'
import { api, type League } from './api'

// Devnet stand-in for SKR; weekly league prizes are paid in it.
export const PRIZE_MINT = address('qB3dgngTWRnyPM5rA5123hJK33bjhiQdgQcSFdRuqMy')

export async function leaguePda(id: bigint) {
  const bytes = new Uint8Array(8)
  new DataView(bytes.buffer).setBigUint64(0, id, true)
  const [pda] = await getProgramDerivedAddress({ programAddress: FLEXD_PROGRAM_ADDRESS, seeds: ['league', bytes] })
  return pda
}

function waitForForeground() {
  if (AppState.currentState === 'active') return Promise.resolve()
  return new Promise<void>((resolve) => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        sub.remove()
        resolve()
      }
    })
  })
}

/** Sends through the wallet, then waits until the cluster confirms. */
export function useSend() {
  const { sendTransactions, client } = useSeekerWallet()
  return async (instructions: Instruction[]) => {
    const sig = await sendTransactions(instructions)
    // Android blocks this app's network while the wallet is in front.
    await waitForForeground()
    for (let i = 0; i < 40; i++) {
      const { value } = await client.rpc.getSignatureStatuses([toSignature(sig)]).send()
      const s = value[0]
      if (s?.err) throw new Error('Transaction failed on-chain')
      if (s?.confirmationStatus === 'confirmed' || s?.confirmationStatus === 'finalized') return sig
      await new Promise((r) => setTimeout(r, 750))
    }
    return sig
  }
}

export function useJoinLeague() {
  const { account } = useSeekerWallet()
  const send = useSend()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (league: League) => {
      if (!account) throw new Error('Connect a wallet first')
      const wallet = createNoopSigner(account.address)
      const leagueAddress = address(league.address)
      // Seeker leagues read the Player PDA; open leagues pass none.
      const ix = league.requiresSeeker
        ? await getJoinLeagueInstructionAsync({ wallet, league: leagueAddress })
        : getJoinLeagueInstruction({
            wallet,
            league: leagueAddress,
            member: (await findMemberPda({ league: leagueAddress, wallet: account.address }))[0],
          })
      const sig = await send([ix])
      // Ask the scorer to record the starting point right away.
      await api('/api/refresh', { method: 'POST', body: JSON.stringify({ league: String(league.id), wallet: account.address }) }).catch(
        () => undefined,
      )
      return sig
    },
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      void qc.invalidateQueries()
    },
  })
}

export function useCreateFriendsLeague() {
  const { account, client } = useSeekerWallet()
  const send = useSend()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ name, days }: { name: string; days: number }) => {
      if (!account) throw new Error('Connect a wallet first')
      const [configAddress] = await findConfigPda()
      const config = await fetchConfig(client.rpc, configAddress)
      const id = config.data.leagueCount
      const league = await leaguePda(id)
      const creator = createNoopSigner(account.address)
      const now = BigInt(Math.floor(Date.now() / 1000))
      const create = await getCreateLeagueInstructionAsync({
        creator,
        league,
        prizeMint: PRIZE_MINT,
        kind: LeagueKind.Friends,
        name: name.slice(0, 32),
        sector: '',
        startsAt: now,
        endsAt: now + BigInt(days * 86400),
        requiresSeeker: false,
      })
      const join = getJoinLeagueInstruction({
        wallet: creator,
        league,
        member: (await findMemberPda({ league, wallet: account.address }))[0],
      })
      await send([create, join])
      return Number(id)
    },
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      void qc.invalidateQueries()
    },
  })
}

export function useClaim() {
  const { account } = useSeekerWallet()
  const send = useSend()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (league: League) => {
      if (!account) throw new Error('Connect a wallet first')
      const leagueAddress = address(league.address)
      const vault = await associatedToken(leagueAddress, address(league.prizeMint))
      const ix = await getClaimInstructionAsync({
        winner: createNoopSigner(account.address),
        league: leagueAddress,
        prizeMint: address(league.prizeMint),
        vault,
      })
      return send([ix])
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

const ATA_PROGRAM = address('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL')
const TOKEN_PROGRAM = address('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')

async function associatedToken(owner: Address, mint: Address) {
  const { getAddressEncoder } = await import('@solana/kit')
  const enc = getAddressEncoder()
  const [pda] = await getProgramDerivedAddress({
    programAddress: ATA_PROGRAM,
    seeds: [enc.encode(owner), enc.encode(TOKEN_PROGRAM), enc.encode(mint)],
  })
  return pda
}

/** Sign-in-with-Solana through the wallet, then the server's mainnet Genesis Token check. */
export function useVerifySeeker() {
  const { signIn, account } = useSeekerWallet()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      if (!account) throw new Error('Connect a wallet first')
      const { nonce, domain, statement, uri } = await api<{ nonce: string; domain: string; statement: string; uri: string }>(
        '/api/siws/nonce',
      )
      const input = {
        domain,
        address: account.address,
        statement,
        uri,
        version: '1',
        chainId: 'solana:mainnet',
        nonce,
        issuedAt: new Date().toISOString(),
      }
      const out = await signIn(input)
      await waitForForeground()
      return api<{ wallet: string; sgtMint: string; signature: string | null }>('/api/siws/verify', {
        method: 'POST',
        body: JSON.stringify({
          input,
          output: {
            account: { address: out.address, publicKey: [...out.publicKey] },
            signature: [...out.signature],
            signedMessage: [...out.signedMessage],
          },
        }),
      })
    },
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      void qc.invalidateQueries()
    },
  })
}
