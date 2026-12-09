import {
  address,
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  getBase58Decoder,
  getBase64EncodedWireTransaction,
  getProgramDerivedAddress,
  getSignatureFromTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  type Address,
  type Instruction,
  type KeyPairSigner,
} from '@solana/kit'
import {
  getLeagueDecoder,
  getMemberDecoder,
  getPlayerDecoder,
  LEAGUE_DISCRIMINATOR,
  MEMBER_DISCRIMINATOR,
  type League,
  type Member,
  type Player,
} from '../../app/anchor/src/client/js/generated'
import { PROGRAM_ID, type Env } from './config'

export const rpcFor = (url: string) => createSolanaRpc(url)

let scorerCache: KeyPairSigner | null = null
export async function scorer(env: Env): Promise<KeyPairSigner> {
  scorerCache ??= await createKeyPairSignerFromBytes(new Uint8Array(JSON.parse(env.SCORER_SECRET)))
  return scorerCache
}

const b58 = getBase58Decoder()

export async function leaguePda(id: bigint): Promise<Address> {
  const bytes = new Uint8Array(8)
  new DataView(bytes.buffer).setBigUint64(0, id, true)
  const [pda] = await getProgramDerivedAddress({ programAddress: address(PROGRAM_ID), seeds: ['league', bytes] })
  return pda
}

export async function memberPda(league: Address, wallet: Address): Promise<Address> {
  const enc = b58Bytes
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(PROGRAM_ID),
    seeds: ['member', enc(league), enc(wallet)],
  })
  return pda
}

export async function playerPda(wallet: Address): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(PROGRAM_ID),
    seeds: ['player', b58Bytes(wallet)],
  })
  return pda
}

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
function b58Bytes(a: string): Uint8Array {
  let n = 0n
  for (const c of a) n = n * 58n + BigInt(ALPHABET.indexOf(c))
  const out = new Uint8Array(32)
  for (let i = 31; i >= 0; i--) {
    out[i] = Number(n & 0xffn)
    n >>= 8n
  }
  return out
}

type Rpc = ReturnType<typeof createSolanaRpc>

async function programAccounts(rpc: Rpc, filters: { offset: number; bytes: string }[]) {
  const res = await rpc
    .getProgramAccounts(address(PROGRAM_ID), {
      encoding: 'base64',
      filters: filters.map((f) => ({ memcmp: { offset: BigInt(f.offset), bytes: f.bytes as never, encoding: 'base58' } })),
    })
    .send()
  return res.map((r) => ({ address: r.pubkey, data: new Uint8Array(Buffer.from(r.account.data[0], 'base64')) }))
}

export type LeagueRow = League & { address: Address }
export type MemberRow = Member & { address: Address }

export async function allLeagues(rpc: Rpc): Promise<LeagueRow[]> {
  const rows = await programAccounts(rpc, [{ offset: 0, bytes: b58.decode(LEAGUE_DISCRIMINATOR) }])
  const dec = getLeagueDecoder()
  return rows.map((r) => ({ ...dec.decode(r.data), address: r.address })).sort((a, b) => Number(a.id - b.id))
}

export async function leagueMembers(rpc: Rpc, league: Address): Promise<MemberRow[]> {
  const rows = await programAccounts(rpc, [
    { offset: 0, bytes: b58.decode(MEMBER_DISCRIMINATOR) },
    { offset: 8, bytes: league },
  ])
  const dec = getMemberDecoder()
  return rows.map((r) => ({ ...dec.decode(r.data), address: r.address }))
}

export async function walletMemberships(rpc: Rpc, wallet: Address): Promise<MemberRow[]> {
  const rows = await programAccounts(rpc, [
    { offset: 0, bytes: b58.decode(MEMBER_DISCRIMINATOR) },
    { offset: 40, bytes: wallet },
  ])
  const dec = getMemberDecoder()
  return rows.map((r) => ({ ...dec.decode(r.data), address: r.address }))
}

export async function fetchPlayerRow(rpc: Rpc, wallet: Address): Promise<Player | null> {
  const { value } = await rpc.getAccountInfo(await playerPda(wallet), { encoding: 'base64' }).send()
  if (!value) return null
  return getPlayerDecoder().decode(new Uint8Array(Buffer.from(value.data[0], 'base64')))
}

/** Signs with the scorer, sends, and polls until confirmed (no websockets in Workers). */
export async function sendAsScorer(env: Env, instructions: Instruction[]): Promise<string> {
  const rpc = rpcFor(env.DEVNET_RPC)
  const signer = await scorer(env)
  const { value: blockhash } = await rpc.getLatestBlockhash().send()
  const tx = await signTransactionMessageWithSigners(
    pipe(
      createTransactionMessage({ version: 0 }),
      (m) => setTransactionMessageFeePayerSigner(signer, m),
      (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
      (m) => appendTransactionMessageInstructions(instructions, m),
    ),
  )
  const sig = getSignatureFromTransaction(tx)
  await rpc.sendTransaction(getBase64EncodedWireTransaction(tx), { encoding: 'base64' }).send()
  for (let i = 0; i < 30; i++) {
    const { value } = await rpc.getSignatureStatuses([sig]).send()
    const s = value[0]
    if (s?.err) throw new Error(`Transaction ${sig} failed: ${JSON.stringify(s.err, (_, v) => (typeof v === 'bigint' ? v.toString() : v))}`)
    if (s?.confirmationStatus === 'confirmed' || s?.confirmationStatus === 'finalized') return sig
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`Transaction ${sig} not confirmed in time`)
}
