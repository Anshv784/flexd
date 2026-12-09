use anchor_lang::prelude::*;

use crate::{
    constants::*,
    error::FlexdError,
    state::{League, Member, Player},
};

#[derive(Accounts)]
pub struct JoinLeague<'info> {
    #[account(mut)]
    pub wallet: Signer<'info>,
    #[account(mut, seeds = [LEAGUE_SEED, &league.id.to_le_bytes()], bump = league.bump)]
    pub league: Account<'info, League>,
    #[account(
        init,
        payer = wallet,
        space = 8 + Member::INIT_SPACE,
        seeds = [MEMBER_SEED, league.key().as_ref(), wallet.key().as_ref()],
        bump
    )]
    pub member: Account<'info, Member>,
    /// Needed only for Seeker-gated leagues.
    #[account(seeds = [PLAYER_SEED, wallet.key().as_ref()], bump = player.bump)]
    pub player: Option<Account<'info, Player>>,
    pub system_program: Program<'info, System>,
}

pub fn handle_join_league(ctx: Context<JoinLeague>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let league = &mut ctx.accounts.league;
    require!(!league.settled && now < league.ends_at, FlexdError::LeagueEnded);
    require!(league.member_count < league.max_members, FlexdError::LeagueFull);
    if league.requires_seeker {
        let verified = ctx.accounts.player.as_ref().map(|p| p.seeker_verified).unwrap_or(false);
        require!(verified, FlexdError::SeekerRequired);
    }

    let member = &mut ctx.accounts.member;
    member.league = league.key();
    member.wallet = ctx.accounts.wallet.key();
    member.joined_at = now;
    member.pnl_cents = 0;
    member.roi_bps = 0;
    member.volume_cents = 0;
    member.trades = 0;
    member.data_hash = [0; 32];
    member.updated_at = now;
    member.bump = ctx.bumps.member;

    league.member_count = league.member_count.checked_add(1).ok_or(FlexdError::Overflow)?;
    emit!(MemberJoined { league: league.key(), wallet: member.wallet });
    Ok(())
}

#[event]
pub struct MemberJoined {
    pub league: Pubkey,
    pub wallet: Pubkey,
}
