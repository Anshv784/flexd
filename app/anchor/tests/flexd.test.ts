import {
  appendTransactionMessageInstructions,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  generateKeyPairSigner,
  getProgramDerivedAddress,
  getSignatureFromTransaction,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  type Address,
  type Instruction,
  type KeyPairSigner,
} from '@solana/kit'
import { getCreateAccountInstruction } from '@solana-program/system'
import {
  fetchToken,
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstructionAsync,
  getInitializeMint2Instruction,
  getMintSize,
  getMintToInstruction,
  TOKEN_PROGRAM_ADDRESS,
} from '@solana-program/token'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  fetchConfig,
  fetchLeague,
  fetchMember,
  fetchPlayer,
  findConfigPda,
  findMemberPda,
  findPlayerPda,
  FLEXD_PROGRAM_ADDRESS,
  getAttestSeekerInstructionAsync,
  getClaimInstructionAsync,
  getCreateLeagueInstructionAsync,
  getFundPrizeInstruction,
  getInitConfigInstructionAsync,
  getJoinLeagueInstruction,
  getJoinLeagueInstructionAsync,
  getPostScoreInstructionAsync,
  getSettleInstruction,
  LeagueKind,
} from '../src'
import { createFundedSigner } from './create-funded-signer'

const rpcUrl = process.env.ANCHOR_PROVIDER_URL!
const rpc = createSolanaRpc(rpcUrl)
const rpcSubscriptions = createSolanaRpcSubscriptions(rpcUrl.replace('http', 'ws').replace('8899', '8900'))
const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions })

async function send(payer: KeyPairSigner, ...instructions: Instruction[]) {
  const { value: blockhash } = await rpc.getLatestBlockhash().send()
  const tx = await signTransactionMessageWithSigners(
    pipe(
      createTransactionMessage({ version: 0 }),
      (m) => setTransactionMessageFeePayerSigner(payer, m),
      (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
      (m) => appendTransactionMessageInstructions(instructions, m),
    ),
  )
  await sendAndConfirm(tx as Parameters<typeof sendAndConfirm>[0], { commitment: 'confirmed' })
  return getSignatureFromTransaction(tx)
}

async function expectError(promise: Promise<unknown>, code: string) {
  const err = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(err, `expected ${code}`).not.toBeNull()
  const text = JSON.stringify(err, (_, v) => (typeof v === 'bigint' ? v.toString() : v)) + String(err)
  expect(text).toMatch(new RegExp(code))
}

async function leaguePda(id: bigint) {
  const idBytes = new Uint8Array(8)
  new DataView(idBytes.buffer).setBigUint64(0, id, true)
  const [address] = await getProgramDerivedAddress({
    programAddress: FLEXD_PROGRAM_ADDRESS,
    seeds: ['league', idBytes],
  })
  return address
}

async function ata(owner: Address, mint: Address) {
  const [address] = await findAssociatedTokenPda({ owner, mint, tokenProgram: TOKEN_PROGRAM_ADDRESS })
  return address
}

const now = () => BigInt(Math.floor(Date.now() / 1000))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('flexd', () => {
  let admin: KeyPairSigner
  let scorer: KeyPairSigner
  let alice: KeyPairSigner
  let bob: KeyPairSigner
  let carol: KeyPairSigner
  let mint: KeyPairSigner
  let global: Address
  let friends: Address
  let globalEnds: bigint

  beforeAll(async () => {
    ;[admin, scorer, alice, bob, carol] = await Promise.all(
      Array.from({ length: 5 }, () => createFundedSigner({ rpc, rpcSubscriptions })),
    )
    mint = await generateKeyPairSigner()
    const space = BigInt(getMintSize())
    const rent = await rpc.getMinimumBalanceForRentExemption(space).send()
    await send(
      admin,
      getCreateAccountInstruction({
        payer: admin,
        newAccount: mint,
        lamports: rent,
        space,
        programAddress: TOKEN_PROGRAM_ADDRESS,
      }),
      getInitializeMint2Instruction({ mint: mint.address, decimals: 6, mintAuthority: admin.address }),
      await getCreateAssociatedTokenIdempotentInstructionAsync({
        payer: admin,
        owner: admin.address,
        mint: mint.address,
      }),
      getMintToInstruction({
        mint: mint.address,
        token: await ata(admin.address, mint.address),
        mintAuthority: admin,
        amount: 10_000_000_000n,
      }),
    )
  })

  it('sets up the config with a scorer', async () => {
    await send(admin, await getInitConfigInstructionAsync({ admin, scorer: scorer.address }))
    const [configAddress] = await findConfigPda()
    const config = await fetchConfig(rpc, configAddress)
    expect(config.data.scorer).toBe(scorer.address)
    expect(config.data.leagueCount).toBe(0n)
  })

  it('lets only the admin open a global league', async () => {
    const args = {
      kind: LeagueKind.Global,
      name: 'Global Weekly',
      sector: '',
      startsAt: now() - 10n,
      endsAt: now() + 3600n,
      requiresSeeker: true,
    }
    await expectError(
      send(
        alice,
        await getCreateLeagueInstructionAsync({
          creator: alice,
          league: await leaguePda(0n),
          prizeMint: mint.address,
          ...args,
        }),
      ),
      'OpenLeagueNeedsAdmin|0x1776',
    )
    // Short window so the settle test can run without waiting an hour.
    globalEnds = now() + 25n
    global = await leaguePda(0n)
    await send(
      admin,
      await getCreateLeagueInstructionAsync({
        creator: admin,
        league: global,
        prizeMint: mint.address,
        ...args,
        endsAt: globalEnds,
      }),
    )
    const league = await fetchLeague(rpc, global)
    expect(league.data.name).toBe('Global Weekly')
    expect(league.data.requiresSeeker).toBe(true)
  })

  it('lets anyone open a friends league', async () => {
    friends = await leaguePda(1n)
    await send(
      alice,
      await getCreateLeagueInstructionAsync({
        creator: alice,
        league: friends,
        prizeMint: mint.address,
        kind: LeagueKind.Friends,
        name: 'Trench Boys',
        sector: '',
        startsAt: now(),
        endsAt: now() + 7n * 86400n,
        requiresSeeker: false,
      }),
    )
    const league = await fetchLeague(rpc, friends)
    expect(league.data.maxMembers).toBe(64)
    expect(league.data.creator).toBe(alice.address)
  })

  it('keeps unverified wallets out of the Seeker league', async () => {
    await expectError(
      send(alice, getJoinLeagueInstruction({ wallet: alice, league: global, member: (await findMemberPda({ league: global, wallet: alice.address }))[0] })),
      'SeekerRequired',
    )
    // Friends leagues are open to anyone.
    const [bobFriend] = await findMemberPda({ league: friends, wallet: bob.address })
    await send(bob, getJoinLeagueInstruction({ wallet: bob, league: friends, member: bobFriend }))
  })

  it('lets one Genesis Token verify only one wallet', async () => {
    const sgtA = (await generateKeyPairSigner()).address
    const sgtB = (await generateKeyPairSigner()).address
    await expectError(
      send(alice, await getAttestSeekerInstructionAsync({ scorer: alice, wallet: alice.address, sgtMint: sgtA })),
      'NotScorer|0x',
    )
    await send(scorer, await getAttestSeekerInstructionAsync({ scorer, wallet: alice.address, sgtMint: sgtA }))
    await expectError(
      send(scorer, await getAttestSeekerInstructionAsync({ scorer, wallet: carol.address, sgtMint: sgtA })),
      'already in use|0x0',
    )
    await send(scorer, await getAttestSeekerInstructionAsync({ scorer, wallet: bob.address, sgtMint: sgtB }))
    const [playerAddress] = await findPlayerPda({ wallet: alice.address })
    const player = await fetchPlayer(rpc, playerAddress)
    expect(player.data.seekerVerified).toBe(true)
    expect(player.data.sgtMint).toBe(sgtA)
  })

  it('lets verified owners join', async () => {
    const [alicePlayer] = await findPlayerPda({ wallet: alice.address })
    const [bobPlayer] = await findPlayerPda({ wallet: bob.address })
    await send(alice, await getJoinLeagueInstructionAsync({ wallet: alice, league: global, player: alicePlayer }))
    await send(bob, await getJoinLeagueInstructionAsync({ wallet: bob, league: global, player: bobPlayer }))
    const league = await fetchLeague(rpc, global)
    expect(league.data.memberCount).toBe(2)
  })

  it('funds the prize pot', async () => {
    await send(
      admin,
      getFundPrizeInstruction({
        funder: admin,
        league: global,
        prizeMint: mint.address,
        funderToken: await ata(admin.address, mint.address),
        vault: await ata(global, mint.address),
        amount: 1_000_000_000n,
      }),
    )
    const vault = await fetchToken(rpc, await ata(global, mint.address))
    expect(vault.data.amount).toBe(1_000_000_000n)
  })

  it('accepts scores only from the scorer', async () => {
    const [aliceMember] = await findMemberPda({ league: global, wallet: alice.address })
    const [bobMember] = await findMemberPda({ league: global, wallet: bob.address })
    const score = (pnl: bigint) => ({
      pnlCents: pnl,
      roiBps: pnl / 10n,
      volumeCents: 1_000_000n,
      trades: 12,
      dataHash: new Uint8Array(32).fill(7),
    })
    await expectError(
      send(alice, await getPostScoreInstructionAsync({ scorer: alice, league: global, member: aliceMember, ...score(99_999_999n) })),
      'NotScorer|0x',
    )
    await send(
      scorer,
      await getPostScoreInstructionAsync({ scorer, league: global, member: aliceMember, ...score(50_000n) }),
      await getPostScoreInstructionAsync({ scorer, league: global, member: bobMember, ...score(90_000n) }),
    )
    const bob1 = await fetchMember(rpc, bobMember)
    expect(bob1.data.pnlCents).toBe(90_000n)
    expect(bob1.data.trades).toBe(12)
  })

  it('settles only after the week ends, with winners in PnL order', async () => {
    const [configAddress] = await findConfigPda()
    const [aliceMember] = await findMemberPda({ league: global, wallet: alice.address })
    const [bobMember] = await findMemberPda({ league: global, wallet: bob.address })
    const settleIx = (winners: Address[]) => {
      const ix = getSettleInstruction({
        scorer,
        config: configAddress,
        league: global,
        vault: vaultAddress,
        resultsHash: new Uint8Array(32).fill(1),
      })
      return { ...ix, accounts: [...ix.accounts, ...winners.map((address) => ({ address, role: 0 }))] } as Instruction
    }
    const vaultAddress = await ata(global, mint.address)
    await expectError(send(scorer, settleIx([bobMember, aliceMember])), 'LeagueNotEnded|0x')

    // Wait on the cluster clock, which can drift from wall time on a local validator.
    const chainNow = async () => {
      const { value } = await rpc
        .getAccountInfo('SysvarC1ock11111111111111111111111111111111' as Address, { encoding: 'base64' })
        .send()
      const bytes = Buffer.from(value!.data[0], 'base64')
      return bytes.readBigInt64LE(32)
    }
    // Surfpool can jump its clock forward; a plain validator just needs the wait.
    await fetch(rpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'surfnet_timeTravel',
        params: [{ absoluteTimestamp: Number(globalEnds + 5n) * 1000 }],
      }),
    }).catch(() => undefined)
    while ((await chainNow()) <= globalEnds + 1n) await sleep(1000)
    await expectError(send(scorer, settleIx([aliceMember, bobMember])), 'BadWinners|0x')
    await send(scorer, settleIx([bobMember, aliceMember]))
    const league = await fetchLeague(rpc, global)
    expect(league.data.settled).toBe(true)
    expect(league.data.winners[0]).toBe(bob.address)
    expect(league.data.payouts[0]).toBe(700_000_000n)
    expect(league.data.payouts[1]).toBe(300_000_000n)
  })

  it('pays each winner once', async () => {
    await send(bob, await getClaimInstructionAsync({ winner: bob, league: global, prizeMint: mint.address, vault: await ata(global, mint.address) }))
    const bobToken = await fetchToken(rpc, await ata(bob.address, mint.address))
    expect(bobToken.data.amount).toBe(700_000_000n)
    await expectError(
      send(bob, await getClaimInstructionAsync({ winner: bob, league: global, prizeMint: mint.address, vault: await ata(global, mint.address) })),
      'AlreadyClaimed|0x',
    )
    await expectError(
      send(carol, await getClaimInstructionAsync({ winner: carol, league: global, prizeMint: mint.address, vault: await ata(global, mint.address) })),
      'NotAWinner|0x',
    )
  })

  it('refuses new members after settlement', async () => {
    const [carolPlayer] = await findPlayerPda({ wallet: carol.address })
    void carolPlayer
    await expectError(
      send(carol, getJoinLeagueInstruction({ wallet: carol, league: global, member: (await findMemberPda({ league: global, wallet: carol.address }))[0] })),
      'LeagueEnded',
    )
  })
})
