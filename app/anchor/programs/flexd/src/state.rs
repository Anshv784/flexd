use anchor_lang::prelude::*;

/// Global settings. `scorer` is the Flexd scoring service key that posts
/// CoinGecko-derived PnL and Seeker attestations.
#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub scorer: Pubkey,
    pub league_count: u64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum LeagueKind {
    /// Everyone, all tokens.
    Global,
    /// Invite only, created by any player.
    Friends,
    /// Only trades of tokens in one CoinGecko category count.
    Sector,
}

#[account]
#[derive(InitSpace)]
pub struct League {
    pub id: u64,
    pub creator: Pubkey,
    pub kind: LeagueKind,
    #[max_len(32)]
    pub name: String,
    /// CoinGecko category id for sector leagues, empty otherwise.
    #[max_len(24)]
    pub sector: String,
    pub starts_at: i64,
    pub ends_at: i64,
    pub requires_seeker: bool,
    pub prize_mint: Pubkey,
    pub vault: Pubkey,
    pub member_count: u32,
    pub max_members: u32,
    pub settled: bool,
    pub winners: [Pubkey; 3],
    pub payouts: [u64; 3],
    pub claimed: [bool; 3],
    /// sha256 of the final leaderboard the scorer published off-chain.
    pub results_hash: [u8; 32],
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Member {
    pub league: Pubkey,
    pub wallet: Pubkey,
    pub joined_at: i64,
    /// PnL for this league window in USD cents (realized + unrealized delta).
    pub pnl_cents: i64,
    /// PnL as a share of the money put to work, in basis points.
    pub roi_bps: i64,
    pub volume_cents: u64,
    pub trades: u32,
    /// sha256 of the sorted trade tx hashes behind this score.
    pub data_hash: [u8; 32],
    pub updated_at: i64,
    pub bump: u8,
}

/// One per wallet. Seeker verification lives here so it carries across leagues.
#[account]
#[derive(InitSpace)]
pub struct Player {
    pub wallet: Pubkey,
    pub seeker_verified: bool,
    pub sgt_mint: Pubkey,
    pub verified_at: i64,
    pub bump: u8,
}

/// One per Seeker Genesis Token. Its existence stops a single phone from
/// verifying more than one wallet.
#[account]
#[derive(InitSpace)]
pub struct SgtClaim {
    pub sgt_mint: Pubkey,
    pub wallet: Pubkey,
    pub bump: u8,
}
