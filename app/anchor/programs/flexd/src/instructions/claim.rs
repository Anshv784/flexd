use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token_interface::{transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked},
};

use crate::{constants::*, error::FlexdError, state::League};

#[derive(Accounts)]
pub struct Claim<'info> {
    #[account(mut)]
    pub winner: Signer<'info>,
    #[account(mut, seeds = [LEAGUE_SEED, &league.id.to_le_bytes()], bump = league.bump, has_one = prize_mint, has_one = vault)]
    pub league: Account<'info, League>,
    pub prize_mint: InterfaceAccount<'info, Mint>,
    #[account(mut)]
    pub vault: InterfaceAccount<'info, TokenAccount>,
    #[account(
        init_if_needed,
        payer = winner,
        associated_token::mint = prize_mint,
        associated_token::authority = winner,
        associated_token::token_program = token_program,
    )]
    pub winner_token: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

pub fn handle_claim(ctx: Context<Claim>) -> Result<()> {
    let league = &ctx.accounts.league;
    require!(league.settled, FlexdError::NotSettled);
    let winner = ctx.accounts.winner.key();
    let place = league.winners.iter().position(|w| *w == winner && *w != Pubkey::default()).ok_or(FlexdError::NotAWinner)?;
    require!(!league.claimed[place], FlexdError::AlreadyClaimed);
    let amount = league.payouts[place];

    let id_bytes = league.id.to_le_bytes();
    let seeds: &[&[u8]] = &[LEAGUE_SEED, &id_bytes, &[league.bump]];
    if amount > 0 {
        transfer_checked(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.key(),
                TransferChecked {
                    from: ctx.accounts.vault.to_account_info(),
                    mint: ctx.accounts.prize_mint.to_account_info(),
                    to: ctx.accounts.winner_token.to_account_info(),
                    authority: ctx.accounts.league.to_account_info(),
                },
                &[seeds],
            ),
            amount,
            ctx.accounts.prize_mint.decimals,
        )?;
    }
    ctx.accounts.league.claimed[place] = true;
    Ok(())
}
