use anchor_lang::prelude::*;
use anchor_spl::token_interface::{transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::{constants::*, error::FlexdError, state::League};

#[derive(Accounts)]
pub struct FundPrize<'info> {
    pub funder: Signer<'info>,
    #[account(seeds = [LEAGUE_SEED, &league.id.to_le_bytes()], bump = league.bump, has_one = prize_mint, has_one = vault)]
    pub league: Account<'info, League>,
    pub prize_mint: InterfaceAccount<'info, Mint>,
    #[account(mut, token::mint = prize_mint, token::authority = funder, token::token_program = token_program)]
    pub funder_token: InterfaceAccount<'info, TokenAccount>,
    #[account(mut)]
    pub vault: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

pub fn handle_fund_prize(ctx: Context<FundPrize>, amount: u64) -> Result<()> {
    require!(!ctx.accounts.league.settled, FlexdError::AlreadySettled);
    transfer_checked(
        CpiContext::new(
            ctx.accounts.token_program.key(),
            TransferChecked {
                from: ctx.accounts.funder_token.to_account_info(),
                mint: ctx.accounts.prize_mint.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
                authority: ctx.accounts.funder.to_account_info(),
            },
        ),
        amount,
        ctx.accounts.prize_mint.decimals,
    )
}
