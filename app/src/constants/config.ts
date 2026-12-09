import type { DappIdentity } from '@solana-mobile/seeker-connect-react-native'
import { createSolanaDevnet, type SolanaCluster } from '@wallet-ui/react-native-kit'

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://flexd.anshverma.tech'
export const SITE = 'https://flexd.anshverma.tech'

// The Seeker wallet ends sessions for custom-scheme identity URIs, so this is the https site.
// Its host is also the Sign-in-with-Solana domain the server checks.
export const IDENTITY: DappIdentity = { name: 'Flexd', uri: SITE, icon: 'icon.png' }

// Leagues, scores and payouts live on devnet; PnL is read from mainnet trading via CoinGecko.
export const CLUSTER: SolanaCluster = createSolanaDevnet({
  url: process.env.EXPO_PUBLIC_DEVNET_RPC ?? 'https://api.devnet.solana.com',
})

export const explorer = (path: string) => `https://explorer.solana.com/${path}?cluster=devnet`
export const solscanTx = (sig: string) => `https://solscan.io/tx/${sig}`
