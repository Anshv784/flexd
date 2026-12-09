use anchor_lang::prelude::*;

#[constant]
pub const CONFIG_SEED: &[u8] = b"config";
#[constant]
pub const LEAGUE_SEED: &[u8] = b"league";
#[constant]
pub const MEMBER_SEED: &[u8] = b"member";
#[constant]
pub const PLAYER_SEED: &[u8] = b"player";
#[constant]
pub const SGT_SEED: &[u8] = b"sgt";

pub const MAX_NAME_LEN: usize = 32;
pub const MAX_SECTOR_LEN: usize = 24;
pub const MAX_FRIENDS_MEMBERS: u32 = 64;
pub const MAX_OPEN_MEMBERS: u32 = 100_000;
/// Prize split for 1st, 2nd and 3rd place, in basis points.
pub const PAYOUT_BPS: [u64; 3] = [5_000, 3_000, 2_000];
