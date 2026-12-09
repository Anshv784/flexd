import { verifySignIn } from '@solana/wallet-standard-util'
import { address } from '@solana/kit'
import { getAttestSeekerInstructionAsync } from '../../app/anchor/src/client/js/generated'
import { rpcFor, scorer, sendAsScorer, fetchPlayerRow } from './chain'
import {
  SGT_GROUP_ADDRESS,
  SGT_METADATA_ADDRESS,
  SGT_MINT_AUTHORITY,
  SIWS_DOMAIN,
  SIWS_STATEMENT,
  TOKEN_2022_PROGRAM,
  type Env,
} from './config'

export async function issueNonce(env: Env): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const nonce = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  await env.FLEXD.put(`nonce:${nonce}`, '1', { expirationTtl: 300 })
  return nonce
}

interface Parsed {
  mintAuthority?: string | null
  extensions?: { extension: string; state: Record<string, string | null> }[]
}

/** Returns the SGT mint held by `wallet` on mainnet, or null. Checks all four SGT properties. */
export async function findSgtMint(env: Env, wallet: string): Promise<string | null> {
  const rpc = rpcFor(env.MAINNET_RPC)
  const { value: accounts } = await rpc
    .getTokenAccountsByOwner(address(wallet), { programId: address(TOKEN_2022_PROGRAM) }, { encoding: 'jsonParsed' })
    .send()
  const mints = accounts
    .map((a) => a.account.data.parsed.info as { mint: string; tokenAmount: { amount: string } })
    .filter((i) => i.tokenAmount.amount !== '0')
    .map((i) => i.mint)
  for (let i = 0; i < mints.length; i += 100) {
    const batch = mints.slice(i, i + 100)
    const { value } = await rpc.getMultipleAccounts(batch.map((m) => address(m)), { encoding: 'jsonParsed' }).send()
    for (let j = 0; j < value.length; j++) {
      const data = value[j]?.data as { parsed?: { info?: Parsed } } | undefined
      const info = data?.parsed?.info
      if (!info) continue
      const ext = (name: string) => info.extensions?.find((e) => e.extension === name)?.state
      const pointer = ext('metadataPointer')
      const member = ext('tokenGroupMember')
      if (
        info.mintAuthority === SGT_MINT_AUTHORITY &&
        pointer?.authority === SGT_MINT_AUTHORITY &&
        pointer?.metadataAddress === SGT_METADATA_ADDRESS &&
        member?.group === SGT_GROUP_ADDRESS
      ) {
        return batch[j]
      }
    }
  }
  return null
}

export interface SignInBody {
  input: { domain: string; address: string; statement?: string; nonce: string; issuedAt?: string; chainId?: string; uri?: string; version?: string }
  output: { account: { address: string; publicKey: number[] }; signature: number[]; signedMessage: number[] }
}

/**
 * Sign-in-with-Solana, then the mainnet SGT check on the *signed* address,
 * then an on-chain attestation. The program refuses a second wallet for the same SGT.
 */
export async function verifySeeker(env: Env, body: SignInBody) {
  const { input, output } = body
  const nonceKey = `nonce:${input.nonce}`
  if (!(await env.FLEXD.get(nonceKey))) throw new Error('Sign-in expired. Try again.')
  await env.FLEXD.delete(nonceKey)

  const ok = verifySignIn(input as never, {
    account: { ...output.account, publicKey: new Uint8Array(output.account.publicKey) } as never,
    signature: new Uint8Array(output.signature),
    signedMessage: new Uint8Array(output.signedMessage),
  } as never)
  if (!ok) throw new Error('Signature check failed.')
  if (input.domain !== SIWS_DOMAIN || input.statement !== SIWS_STATEMENT) throw new Error('Wrong sign-in domain.')
  const wallet = output.account.address
  if (wallet !== input.address) throw new Error('Signed address mismatch.')

  const existing = await fetchPlayerRow(rpcFor(env.DEVNET_RPC), address(wallet))
  if (existing?.seekerVerified) return { wallet, sgtMint: existing.sgtMint, signature: null, already: true }

  let sgtMint = await findSgtMint(env, wallet)
  // Testing path for builders and judges without a Seeker: an explicit allowlist,
  // recorded with a synthetic per-wallet "mint" so it never collides with a real SGT.
  if (!sgtMint && env.DEV_SEEKER_ALLOWLIST?.split(',').map((s) => s.trim()).includes(wallet)) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`flexd-dev:${wallet}`)))
    const { getAddressDecoder } = await import('@solana/kit')
    sgtMint = getAddressDecoder().decode(digest)
  }
  if (!sgtMint) throw new Error('No Seeker Genesis Token in this wallet.')

  const ix = await getAttestSeekerInstructionAsync({
    scorer: await scorer(env),
    wallet: address(wallet),
    sgtMint: address(sgtMint),
  })
  const signature = await sendAsScorer(env, [ix]).catch((e: Error) => {
    if (/already in use/.test(e.message)) throw new Error('This Seeker already verified another wallet.')
    throw e
  })
  return { wallet, sgtMint, signature, already: false }
}

export { SIWS_DOMAIN, SIWS_STATEMENT }
