/**
 * End-to-end check against a running worker (default localhost:8787):
 * SIWS sign-in -> Seeker attestation -> join Global -> score -> receipt.
 * Uses ~/.config/solana/id.json, which must be on DEV_SEEKER_ALLOWLIST.
 *   npx tsx anchor/scripts/e2e-devnet.ts [workerUrl]
 */
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import {
  appendTransactionMessageInstructions,
  createKeyPairSignerFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  getSignatureFromTransaction,
  signBytes,
} from '@solana/kit'
import { createSignInMessage } from '@solana/wallet-standard-util'
import { getJoinLeagueInstructionAsync } from '../src/client/js/generated'

const api = process.argv[2] ?? 'http://localhost:8787'
const rpc = createSolanaRpc(process.env.DEVNET_RPC ?? 'https://api.devnet.solana.com')

async function main() {
  const bytes = new Uint8Array(JSON.parse(readFileSync(`${homedir()}/.config/solana/id.json`, 'utf8')))
  const me = await createKeyPairSignerFromBytes(bytes)
  console.log('wallet', me.address)

  const { nonce, domain, statement, uri } = await (await fetch(`${api}/api/siws/nonce`)).json()
  const input = { domain, address: me.address, statement, uri, version: '1', chainId: 'solana:mainnet', nonce, issuedAt: new Date().toISOString() }
  const message = createSignInMessage(input)
  const signature = await signBytes(me.keyPair.privateKey, message)
  const publicKey = new Uint8Array(await crypto.subtle.exportKey('raw', me.keyPair.publicKey))
  const verify = await fetch(`${api}/api/siws/verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      input,
      output: { account: { address: me.address, publicKey: [...publicKey] }, signature: [...signature], signedMessage: [...message] },
    }),
  })
  console.log('verify', verify.status, await verify.text())

  const leagues = await (await fetch(`${api}/api/leagues`)).json()
  const global = leagues.find((l: { kind: string; settled: boolean }) => l.kind === 'global' && !l.settled)
  const me1 = await (await fetch(`${api}/api/me/${me.address}`)).json()
  if (!me1.entries.some((e: { league: { address: string } }) => e.league.address === global.address)) {
    const ix = await getJoinLeagueInstructionAsync({ wallet: me, league: global.address })
    const { value } = await rpc.getLatestBlockhash().send()
    const tx = await signTransactionMessageWithSigners(
      pipe(
        createTransactionMessage({ version: 0 }),
        (m) => setTransactionMessageFeePayerSigner(me, m),
        (m) => setTransactionMessageLifetimeUsingBlockhash(value, m),
        (m) => appendTransactionMessageInstructions([ix], m),
      ),
    )
    await rpc.sendTransaction(getBase64EncodedWireTransaction(tx), { encoding: 'base64' }).send()
    console.log('joined', getSignatureFromTransaction(tx))
    await new Promise((r) => setTimeout(r, 8000))
  }
  const refresh = await fetch(`${api}/api/refresh`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ league: String(global.id), wallet: me.address }),
  })
  console.log('refresh', refresh.status, (await refresh.text()).slice(0, 300))
  const me2 = await (await fetch(`${api}/api/me/${me.address}`)).json()
  console.log('me', JSON.stringify(me2).slice(0, 400))
  const receipt = await fetch(`${api}/api/receipt/${global.id}/${me.address}`)
  console.log('receipt', receipt.status, (await receipt.text()).slice(0, 300))
  const card = await fetch(`${api}/api/card/${global.id}/${me.address}.png`)
  console.log('card', card.status, card.headers.get('content-type'), (await card.arrayBuffer()).byteLength, 'bytes')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
