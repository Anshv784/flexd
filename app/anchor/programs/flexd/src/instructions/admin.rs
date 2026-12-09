use anchor_lang::prelude::*;

use crate::{constants::*, error::FlexdError, state::Config};

#[derive(Accounts)]
pub struct InitConfig<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(init, payer = admin, space = 8 + Config::INIT_SPACE, seeds = [CONFIG_SEED], bump)]
    pub config: Account<'info, Config>,
    pub system_program: Program<'info, System>,
}

pub fn handle_init_config(ctx: Context<InitConfig>, scorer: Pubkey) -> Result<()> {
    let config = &mut ctx.accounts.config;
    config.admin = ctx.accounts.admin.key();
    config.scorer = scorer;
    config.league_count = 0;
    config.bump = ctx.bumps.config;
    Ok(())
}

#[derive(Accounts)]
pub struct SetScorer<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [CONFIG_SEED], bump = config.bump, has_one = admin @ FlexdError::NotAdmin)]
    pub config: Account<'info, Config>,
}

pub fn handle_set_scorer(ctx: Context<SetScorer>, scorer: Pubkey) -> Result<()> {
    ctx.accounts.config.scorer = scorer;
    Ok(())
}
