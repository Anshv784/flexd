# Flexd

**Proof, not screenshots.** Weekly trading leagues for Seeker owners. Your rank comes from your real Solana trades, scored with CoinGecko on-chain data and posted to Solana. One phone, one player.

- **APK:** [Download the latest Flexd APK](../../releases/latest)
- **Program (devnet):** `LRQRUiFDtahrufJ64aqh8DG52eX8WU4nQ5mTXhJ2rwt`
- **Demo video:** [flexd_demo.mp4](../../releases/download/v1.0.0/flexd_demo.mp4) (2:24)

<p>
<img src="docs/screens/1-welcome.png" width="200" alt="Welcome">
<img src="docs/screens/2-my-week.png" width="200" alt="My week">
<img src="docs/screens/4-full-table.png" width="200" alt="League table">
<img src="docs/screens/5-receipt.png" width="200" alt="Receipt">
</p>
<p>
<img src="docs/screens/3-standings.png" width="200" alt="Standings and chart">
<img src="docs/screens/6-leagues.png" width="200" alt="Leagues">
<img src="docs/screens/7-me.png" width="200" alt="Seeker verification and scoring">
</p>

<sub>Screenshots are from the app built with <code>EXPO_PUBLIC_DEMO=1</code>, which fills the leagues with a sample week so every screen has something on it. The regular build reads the live server.</sub>

## Why

Crypto Twitter runs on PnL screenshots, and screenshots are easy to fake. Flexd replaces them with a receipt anyone can check. Each player is one verified Seeker, the score comes from the wallet's actual trades, and the result lives on Solana.

## How it works

1. **Connect** with Seeker Connect or any Mobile Wallet Adapter wallet.
2. **Verify your Seeker.** Sign in once with Sign-In With Solana. The server checks the wallet holds a Seeker Genesis Token on mainnet (Token-2022 mint, group and metadata pointer checked against the official SGT authority) and records it on-chain. One Genesis Token can verify only one wallet, so nobody farms the board with spare wallets.
3. **Join a league.**
   - **Global Weekly**: every Solana trade counts, Seeker only.
   - **Long Tail League**: only tokens that aren't listed on CoinGecko's main markets or that came out of a launchpad.
   - **Friends**: anyone can start one, invite by QR code or link.
4. **Trade as normal.** Every 10 minutes the scorer pulls your PnL and trades from CoinGecko, works out the change since you joined, and posts it to your league account on Solana with a hash of the trades behind it.
5. **Settle and claim.** When the week ends, the league settles on-chain and the top three claim the SKR pot (50/30/20).

## How CoinGecko API is used

CoinGecko is the scoring engine. Without it there is no score.

| Endpoint | What Flexd uses it for |
| --- | --- |
| `GET /onchain/wallets/{wallet}/pnl?networks=solana` | Realized and unrealized PnL per token. Snapshotted at join; the score is the change since then. |
| `GET /onchain/networks/solana/wallets/{wallet}/trades` | The trades behind the score: trade count, volume, ROI base, and the tx hashes that get hashed into the on-chain proof. |
| `GET /onchain/networks/solana/tokens/multi/{addresses}` | `coingecko_coin_id` and `launchpad_details` decide which tokens count in the Long Tail League. |
| `GET /insights?coin_id=` | "Why it moved": AI Coin Insights for your best token of the week. |

All calls run in the Cloudflare Worker (`worker/src/coingecko.ts`) with the key held as a secret. The APK never contains a key. Every screen that shows this data says **Data by CoinGecko API**.

## How Solana Mobile is used

- **Seeker Connect / Mobile Wallet Adapter** (`@solana-mobile/seeker-connect-react-native`): connect, Sign-In With Solana, and signing every transaction (join, create league, claim).
- **Seeker Genesis Token**: sybil resistance. Global and Long Tail leagues require a verified SGT, attested on-chain in a `Player` account plus an `SgtClaim` account that locks each token to one wallet.
- **SKR**: the prize token for league pots (a devnet stand-in mint on devnet).
- **Native Android**: home-screen rank widget, background rank sync with "someone just passed you" notifications, camera QR invites, haptics, and a receipt that tilts with the phone.
- **Solana Actions / Blinks**: every receipt has a shareable link that unfurls as a Blink with "Join" for the league.

## Architecture

```
app/              Expo + React Native (TypeScript), Skia, Reanimated; type set in Anton, Archivo and JetBrains Mono
app/anchor/       Anchor program "flexd" + Codama client + tests
worker/           Cloudflare Worker (Hono): CoinGecko scoring, SIWS, Blinks, receipt images, cron
```

**On-chain accounts:** `Config`, `League` (kind, window, prize vault, winners, payouts), `Member` (PnL, ROI, volume, trades, data hash), `Player` (Seeker verified), `SgtClaim` (one SGT per wallet).

**Instructions:** `init_config`, `set_scorer`, `create_league`, `join_league`, `fund_prize`, `attest_seeker`, `post_score`, `settle`, `claim`.

## Run it

### Program

```sh
cd app/anchor
pnpm install
anchor build && pnpm test       # 11 tests on Surfpool
```

### Worker

```sh
cd worker
pnpm install
cp .env.example .dev.vars        # fill in your keys
pnpm wrangler dev
pnpm test
```

### App

```sh
cd app
pnpm install
cp .env.example .env
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

## License

MIT
