use anchor_lang::prelude::*;
use anchor_spl::token_interface::TokenAccount;

use crate::{
    constants::*,
    error::FlexdError,
    state::{Config, League, Member, Player, SgtClaim},
};

/// The scorer checked off-chain (mainnet Token-2022 group membership) that
/// `wallet` holds `sgt_mint`, and the wallet proved control by signing in.
/// The SgtClaim PDA makes each Genesis Token usable for one wallet only.
#[derive(Accounts)]
#[instruction(sgt_mint: Pubkey)]
pub struct AttestSeeker<'info> {
    #[account(mut)]
    pub scorer: Signer<'info>,
    #[account(seeds = [CONFIG_SEED], bump = config.bump, has_one = scorer @ FlexdError::NotScorer)]
    pub config: Account<'info, Config>,
    /// CHECK: any wallet; it is only used as a seed and recorded.
    pub wallet: UncheckedAccount<'info>,
    #[account(
        init_if_needed,
        payer = scorer,
        space = 8 + Player::INIT_SPACE,
        seeds = [PLAYER_SEED, wallet.key().as_ref()],
        bump
    )]
    pub player: Account<'info, Player>,
    #[account(
        init,
        payer = scorer,
        space = 8 + SgtClaim::INIT_SPACE,
        seeds = [SGT_SEED, sgt_mint.as_ref()],
        bump
    )]
    pub sgt_claim: Account<'info, SgtClaim>,
    pub system_program: Program<'info, System>,
}

pub fn handle_attest_seeker(ctx: Context<AttestSeeker>, sgt_mint: Pubkey) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let player = &mut ctx.accounts.player;
    player.wallet = ctx.accounts.wallet.key();
    player.seeker_verified = true;
    player.sgt_mint = sgt_mint;
    player.verified_at = now;
    player.bump = ctx.bumps.player;

    let claim = &mut ctx.accounts.sgt_claim;
    claim.sgt_mint = sgt_mint;
    claim.wallet = player.wallet;
    claim.bump = ctx.bumps.sgt_claim;
    emit!(SeekerVerified { wallet: player.wallet, sgt_mint });
    Ok(())
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct ScoreArgs {
    pub pnl_cents: i64,
    pub roi_bps: i64,
    pub volume_cents: u64,
    pub trades: u32,
    pub data_hash: [u8; 32],
}

#[derive(Accounts)]
pub struct PostScore<'info> {
    pub scorer: Signer<'info>,
    #[account(seeds = [CONFIG_SEED], bump = config.bump, has_one = scorer @ FlexdError::NotScorer)]
    pub config: Account<'info, Config>,
    #[account(seeds = [LEAGUE_SEED, &league.id.to_le_bytes()], bump = league.bump)]
    pub league: Account<'info, League>,
    #[account(mut, seeds = [MEMBER_SEED, league.key().as_ref(), member.wallet.as_ref()], bump = member.bump, has_one = league)]
    pub member: Account<'info, Member>,
}

pub fn handle_post_score(ctx: Context<PostScore>, args: ScoreArgs) -> Result<()> {
    require!(!ctx.accounts.league.settled, FlexdError::AlreadySettled);
    let member = &mut ctx.accounts.member;
    member.pnl_cents = args.pnl_cents;
    member.roi_bps = args.roi_bps;
    member.volume_cents = args.volume_cents;
    member.trades = args.trades;
    member.data_hash = args.data_hash;
    member.updated_at = Clock::get()?.unix_timestamp;
    emit!(ScorePosted { league: member.league, wallet: member.wallet, pnl_cents: args.pnl_cents, data_hash: args.data_hash });
    Ok(())
}

/// Closes the league. Winners are passed as their Member accounts in
/// `remaining_accounts` (1 to 3, best first), so the program checks each one
/// really belongs to this league and that they are ordered by PnL.
#[derive(Accounts)]
pub struct Settle<'info> {
    pub scorer: Signer<'info>,
    #[account(seeds = [CONFIG_SEED], bump = config.bump, has_one = scorer @ FlexdError::NotScorer)]
    pub config: Account<'info, Config>,
    #[account(mut, seeds = [LEAGUE_SEED, &league.id.to_le_bytes()], bump = league.bump, has_one = vault)]
    pub league: Account<'info, League>,
    pub vault: InterfaceAccount<'info, TokenAccount>,
}

pub fn handle_settle<'info>(ctx: Context<'info, Settle<'info>>, results_hash: [u8; 32]) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let league = &mut ctx.accounts.league;
    require!(!league.settled, FlexdError::AlreadySettled);
    require!(now >= league.ends_at, FlexdError::LeagueNotEnded);

    let winners = ctx.remaining_accounts;
    require!(winners.len() <= 3, FlexdError::BadWinners);
    require!(winners.len() as u32 <= league.member_count, FlexdError::BadWinners);

    let mut last_pnl = i64::MAX;
    let mut wallets = [Pubkey::default(); 3];
    for (i, info) in winners.iter().enumerate() {
        let member: Account<Member> = Account::try_from(info)?;
        require_keys_eq!(member.league, league.key(), FlexdError::BadWinners);
        require!(member.pnl_cents <= last_pnl, FlexdError::BadWinners);
        require!(!wallets[..i].contains(&member.wallet), FlexdError::BadWinners);
        last_pnl = member.pnl_cents;
        wallets[i] = member.wallet;
    }

    // Split the pot 50/30/20; with fewer winners the unused shares go to 1st.
    let pot = ctx.accounts.vault.amount;
    let mut payouts = [0u64; 3];
    let mut paid = 0u64;
    for i in 1..winners.len() {
        payouts[i] = pot.checked_mul(PAYOUT_BPS[i]).ok_or(FlexdError::Overflow)? / 10_000;
        paid += payouts[i];
    }
    if !winners.is_empty() {
        payouts[0] = pot - paid;
    }

    league.winners = wallets;
    league.payouts = payouts;
    league.results_hash = results_hash;
    league.settled = true;
    emit!(LeagueSettled { league: league.key(), winners: wallets, payouts, results_hash });
    Ok(())
}

#[event]
pub struct SeekerVerified {
    pub wallet: Pubkey,
    pub sgt_mint: Pubkey,
}

#[event]
pub struct ScorePosted {
    pub league: Pubkey,
    pub wallet: Pubkey,
    pub pnl_cents: i64,
    pub data_hash: [u8; 32],
}

#[event]
pub struct LeagueSettled {
    pub league: Pubkey,
    pub winners: [Pubkey; 3],
    pub payouts: [u64; 3],
    pub results_hash: [u8; 32],
}
