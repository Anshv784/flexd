use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token_interface::{Mint, TokenAccount, TokenInterface},
};

use crate::{
    constants::*,
    error::FlexdError,
    state::{Config, League, LeagueKind},
};

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct CreateLeagueArgs {
    pub kind: LeagueKind,
    pub name: String,
    pub sector: String,
    pub starts_at: i64,
    pub ends_at: i64,
    pub requires_seeker: bool,
}

#[derive(Accounts)]
pub struct CreateLeague<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(mut, seeds = [CONFIG_SEED], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        init,
        payer = creator,
        space = 8 + League::INIT_SPACE,
        seeds = [LEAGUE_SEED, &config.league_count.to_le_bytes()],
        bump
    )]
    pub league: Account<'info, League>,
    pub prize_mint: InterfaceAccount<'info, Mint>,
    #[account(
        init,
        payer = creator,
        associated_token::mint = prize_mint,
        associated_token::authority = league,
        associated_token::token_program = token_program,
    )]
    pub vault: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

pub fn handle_create_league(ctx: Context<CreateLeague>, args: CreateLeagueArgs) -> Result<()> {
    require!(args.name.len() <= MAX_NAME_LEN, FlexdError::NameTooLong);
    require!(args.sector.len() <= MAX_SECTOR_LEN, FlexdError::SectorTooLong);
    require!(args.ends_at > args.starts_at, FlexdError::BadSchedule);
    let is_admin = ctx.accounts.creator.key() == ctx.accounts.config.admin;
    // Global and sector leagues are public competitions; only the admin opens them.
    if args.kind != LeagueKind::Friends {
        require!(is_admin, FlexdError::OpenLeagueNeedsAdmin);
    }

    let config = &mut ctx.accounts.config;
    let league = &mut ctx.accounts.league;
    league.id = config.league_count;
    league.creator = ctx.accounts.creator.key();
    league.kind = args.kind;
    league.name = args.name;
    league.sector = args.sector;
    league.starts_at = args.starts_at;
    league.ends_at = args.ends_at;
    league.requires_seeker = args.requires_seeker;
    league.prize_mint = ctx.accounts.prize_mint.key();
    league.vault = ctx.accounts.vault.key();
    league.member_count = 0;
    league.max_members = if args.kind == LeagueKind::Friends { MAX_FRIENDS_MEMBERS } else { MAX_OPEN_MEMBERS };
    league.settled = false;
    league.winners = [Pubkey::default(); 3];
    league.payouts = [0; 3];
    league.claimed = [false; 3];
    league.results_hash = [0; 32];
    league.bump = ctx.bumps.league;

    config.league_count = config.league_count.checked_add(1).ok_or(FlexdError::Overflow)?;
    emit!(LeagueCreated { league: league.key(), id: league.id, creator: league.creator });
    Ok(())
}

#[event]
pub struct LeagueCreated {
    pub league: Pubkey,
    pub id: u64,
    pub creator: Pubkey,
}
