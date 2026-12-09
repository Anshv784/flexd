use anchor_lang::prelude::*;

#[error_code]
pub enum FlexdError {
    #[msg("Only the Flexd admin can do this")]
    NotAdmin,
    #[msg("Only the Flexd scorer can do this")]
    NotScorer,
    #[msg("Name is too long")]
    NameTooLong,
    #[msg("Sector is too long")]
    SectorTooLong,
    #[msg("A league must end after it starts")]
    BadSchedule,
    #[msg("Unknown league kind")]
    BadKind,
    #[msg("Only the admin can create open leagues")]
    OpenLeagueNeedsAdmin,
    #[msg("This league has ended")]
    LeagueEnded,
    #[msg("This league has not ended yet")]
    LeagueNotEnded,
    #[msg("This league is already settled")]
    AlreadySettled,
    #[msg("This league is not settled yet")]
    NotSettled,
    #[msg("This league is full")]
    LeagueFull,
    #[msg("This league is for verified Seeker owners only")]
    SeekerRequired,
    #[msg("Winner list is invalid")]
    BadWinners,
    #[msg("You are not a winner of this league")]
    NotAWinner,
    #[msg("Prize already claimed")]
    AlreadyClaimed,
    #[msg("Math overflow")]
    Overflow,
}
