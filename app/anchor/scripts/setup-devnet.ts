/**
 * One-time devnet setup: config (admin = scorer), a stand-in SKR mint for
 * prizes, this week's Global and Long Tail leagues, and their prize pots.
 *   npx tsx anchor/scripts/setup-devnet.ts
 */
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import {
  address,
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  generateKeyPairSigner,
  getProgramDerivedAddress,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  type Instruction,
  type KeyPairSigner,
} from '@solana/kit'
import { getCreateAccountInstruction } from '@solana-program/system'
import {
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstructionAsync,
  getInitializeMint2Instruction,
  getMintSize,
  getMintToInstruction,
  TOKEN_PROGRAM_ADDRESS,
} from '@solana-program/token'
import {
  fetchMaybeConfig,
  findConfigPda,
  FLEXD_PROGRAM_ADDRESS,
  getCreateLeagueInstructionAsync,
  getFundPrizeInstruction,
  getInitConfigInstructionAsync,
  LeagueKind,
} from '../src/client/js/generated'

const rpc = createSolanaRpc('https://api.devnet.solana.com')
const rpcSubscriptions = createSolanaRpcSubscriptions('wss://api.devnet.solana.com')
const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions })

async function send(payer: KeyPairSigner, ...ixs: Instruction[]) {
  const { value } = await rpc.getLatestBlockhash().send()
  const tx = await signTransactionMessageWithSigners(
    pipe(
      createTransactionMessage({ version: 0 }),
      (m) => setTransactionMessageFeePayerSigner(payer, m),
      (m) => setTransactionMessageLifetimeUsingBlockhash(value, m),
      (m) => appendTransactionMessageInstructions(ixs, m),
    ),
  )
  await sendAndConfirm(tx as never, { commitment: 'confirmed' })
}

async function leaguePda(id: bigint) {
  const b = new Uint8Array(8)
  new DataView(b.buffer).setBigUint64(0, id, true)
  return (await getProgramDerivedAddress({ programAddress: FLEXD_PROGRAM_ADDRESS, seeds: ['league', b] }))[0]
}

/** Monday 00:00 UTC of the current week, and the Monday after. */
export function weekWindow(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const sinceMonday = (d.getUTCDay() + 6) % 7
  const start = d.getTime() / 1000 - sinceMonday * 86400
  return { start: BigInt(start), end: BigInt(start + 7 * 86400) }
}

async function main() {
const scorer = await createKeyPairSignerFromBytes(
  new Uint8Array(JSON.parse(readFileSync(`${homedir()}/.config/solana/flexd-scorer.json`, 'utf8'))),
)
const [configAddress] = await findConfigPda()
let config = await fetchMaybeConfig(rpc, configAddress)
if (!config.exists) {
  await send(scorer, await getInitConfigInstructionAsync({ admin: scorer, scorer: scorer.address }))
  config = await fetchMaybeConfig(rpc, configAddress)
  console.log('config created', configAddress)
}
if (!config.exists) throw new Error('config missing')

const mint = await generateKeyPairSigner()
const space = BigInt(getMintSize())
const [scorerAta] = await findAssociatedTokenPda({ owner: scorer.address, mint: mint.address, tokenProgram: TOKEN_PROGRAM_ADDRESS })
await send(
  scorer,
  getCreateAccountInstruction({
    payer: scorer,
    newAccount: mint,
    lamports: await rpc.getMinimumBalanceForRentExemption(space).send(),
    space,
    programAddress: TOKEN_PROGRAM_ADDRESS,
  }),
  getInitializeMint2Instruction({ mint: mint.address, decimals: 6, mintAuthority: scorer.address }),
  await getCreateAssociatedTokenIdempotentInstructionAsync({ payer: scorer, owner: scorer.address, mint: mint.address }),
  getMintToInstruction({ mint: mint.address, token: scorerAta, mintAuthority: scorer, amount: 1_000_000_000_000n }),
)
console.log('prize mint (devnet SKR stand-in)', mint.address)

const { start, end } = weekWindow()
let id = config.data.leagueCount
for (const [name, kind, sector, pot] of [
  ['Global Weekly', LeagueKind.Global, '', 10_000n],
  ['Long Tail League', LeagueKind.Sector, 'long-tail', 5_000n],
] as const) {
  const league = await leaguePda(id)
  await send(
    scorer,
    await getCreateLeagueInstructionAsync({
      creator: scorer,
      league,
      prizeMint: mint.address,
      kind,
      name,
      sector,
      startsAt: start,
      endsAt: end,
      requiresSeeker: true,
    }),
  )
  const [vault] = await findAssociatedTokenPda({ owner: league, mint: mint.address, tokenProgram: TOKEN_PROGRAM_ADDRESS })
  await send(
    scorer,
    getFundPrizeInstruction({ funder: scorer, league, prizeMint: mint.address, funderToken: scorerAta, vault, amount: pot * 1_000_000n }),
  )
  console.log(`league ${id} ${name}`, league, `ends ${new Date(Number(end) * 1000).toISOString()}`)
  id++
}
console.log('PRIZE_MINT=' + mint.address, address(scorer.address))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
