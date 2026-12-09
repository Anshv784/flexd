pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("LRQRUiFDtahrufJ64aqh8DG52eX8WU4nQ5mTXhJ2rwt");

#[program]
pub mod flexd {
    use super::*;

    pub fn init_config(ctx: Context<InitConfig>, scorer: Pubkey) -> Result<()> {
        instructions::admin::handle_init_config(ctx, scorer)
    }

    pub fn set_scorer(ctx: Context<SetScorer>, scorer: Pubkey) -> Result<()> {
        instructions::admin::handle_set_scorer(ctx, scorer)
    }

    pub fn create_league(ctx: Context<CreateLeague>, args: CreateLeagueArgs) -> Result<()> {
        instructions::create_league::handle_create_league(ctx, args)
    }

    pub fn join_league(ctx: Context<JoinLeague>) -> Result<()> {
        instructions::join_league::handle_join_league(ctx)
    }

    pub fn fund_prize(ctx: Context<FundPrize>, amount: u64) -> Result<()> {
        instructions::fund_prize::handle_fund_prize(ctx, amount)
    }

    pub fn attest_seeker(ctx: Context<AttestSeeker>, sgt_mint: Pubkey) -> Result<()> {
        instructions::scorer::handle_attest_seeker(ctx, sgt_mint)
    }

    pub fn post_score(ctx: Context<PostScore>, args: ScoreArgs) -> Result<()> {
        instructions::scorer::handle_post_score(ctx, args)
    }

    pub fn settle<'info>(ctx: Context<'info, Settle<'info>>, results_hash: [u8; 32]) -> Result<()> {
        instructions::scorer::handle_settle(ctx, results_hash)
    }

    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        instructions::claim::handle_claim(ctx)
    }
}
