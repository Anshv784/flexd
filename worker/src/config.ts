export const PROGRAM_ID = 'LRQRUiFDtahrufJ64aqh8DG52eX8WU4nQ5mTXhJ2rwt'

// Seeker Genesis Token, per docs.solanamobile.com. All four must match.
export const SGT_MINT_AUTHORITY = 'GT2zuHVaZQYZSyQMgJPLzvkmyztfyXg2NJunqFp4p3A4'
export const SGT_METADATA_ADDRESS = 'GT22s89nU4iWFkNXj1Bw6uYhJJWDRPpShHt4Bk8f99Te'
export const SGT_GROUP_ADDRESS = 'GT22s89nU4iWFkNXj1Bw6uYhJJWDRPpShHt4Bk8f99Te'
export const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'

export const SIWS_DOMAIN = 'flexd.anshverma.tech'
export const SIWS_STATEMENT = 'Sign in to Flexd to verify you own a Seeker'

export interface Env {
  FLEXD: KVNamespace
  COINGECKO_API_KEY: string
  /** JSON array of the scorer keypair's 64 secret-key bytes. */
  SCORER_SECRET: string
  DEVNET_RPC: string
  MAINNET_RPC: string
  PUBLIC_URL: string
  /** Prize token for weekly leagues (devnet stand-in for SKR). */
  PRIZE_MINT: string
  /** Comma-separated wallets treated as Seeker owners, for testing without a device. */
  DEV_SEEKER_ALLOWLIST?: string
}
