/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/flexd.json`.
 */
export type Flexd = {
  "address": "LRQRUiFDtahrufJ64aqh8DG52eX8WU4nQ5mTXhJ2rwt",
  "metadata": {
    "name": "flexd",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Flexd: weekly PnL leagues for verified Seeker owners"
  },
  "instructions": [
    {
      "name": "attestSeeker",
      "discriminator": [
        218,
        93,
        49,
        121,
        215,
        191,
        28,
        145
      ],
      "accounts": [
        {
          "name": "scorer",
          "writable": true,
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "wallet"
        },
        {
          "name": "player",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  121,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "sgtClaim",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  103,
                  116
                ]
              },
              {
                "kind": "arg",
                "path": "sgtMint"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "sgtMint",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "claim",
      "discriminator": [
        62,
        198,
        214,
        193,
        213,
        159,
        108,
        210
      ],
      "accounts": [
        {
          "name": "winner",
          "writable": true,
          "signer": true
        },
        {
          "name": "league",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  101,
                  97,
                  103,
                  117,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "league.id",
                "account": "league"
              }
            ]
          }
        },
        {
          "name": "prizeMint",
          "relations": [
            "league"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "relations": [
            "league"
          ]
        },
        {
          "name": "winnerToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "winner"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "prizeMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "createLeague",
      "discriminator": [
        129,
        229,
        70,
        201,
        64,
        57,
        180,
        164
      ],
      "accounts": [
        {
          "name": "creator",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "league",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  101,
                  97,
                  103,
                  117,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "config.leagueCount",
                "account": "config"
              }
            ]
          }
        },
        {
          "name": "prizeMint"
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "league"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "prizeMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "args",
          "type": {
            "defined": {
              "name": "createLeagueArgs"
            }
          }
        }
      ]
    },
    {
      "name": "fundPrize",
      "discriminator": [
        243,
        117,
        119,
        184,
        213,
        156,
        93,
        153
      ],
      "accounts": [
        {
          "name": "funder",
          "signer": true
        },
        {
          "name": "league",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  101,
                  97,
                  103,
                  117,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "league.id",
                "account": "league"
              }
            ]
          }
        },
        {
          "name": "prizeMint",
          "relations": [
            "league"
          ]
        },
        {
          "name": "funderToken",
          "writable": true
        },
        {
          "name": "vault",
          "writable": true,
          "relations": [
            "league"
          ]
        },
        {
          "name": "tokenProgram"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "initConfig",
      "discriminator": [
        23,
        235,
        115,
        232,
        168,
        96,
        1,
        231
      ],
      "accounts": [
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "scorer",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "joinLeague",
      "discriminator": [
        32,
        4,
        179,
        25,
        65,
        34,
        15,
        127
      ],
      "accounts": [
        {
          "name": "wallet",
          "writable": true,
          "signer": true
        },
        {
          "name": "league",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  101,
                  97,
                  103,
                  117,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "league.id",
                "account": "league"
              }
            ]
          }
        },
        {
          "name": "member",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  101,
                  109,
                  98,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "league"
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "player",
          "docs": [
            "Needed only for Seeker-gated leagues."
          ],
          "optional": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  108,
                  97,
                  121,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "wallet"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "postScore",
      "discriminator": [
        127,
        223,
        222,
        154,
        161,
        111,
        88,
        150
      ],
      "accounts": [
        {
          "name": "scorer",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "league",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  101,
                  97,
                  103,
                  117,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "league.id",
                "account": "league"
              }
            ]
          },
          "relations": [
            "member"
          ]
        },
        {
          "name": "member",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  109,
                  101,
                  109,
                  98,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "league"
              },
              {
                "kind": "account",
                "path": "member.wallet",
                "account": "member"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "args",
          "type": {
            "defined": {
              "name": "scoreArgs"
            }
          }
        }
      ]
    },
    {
      "name": "setScorer",
      "discriminator": [
        80,
        33,
        222,
        168,
        232,
        44,
        41,
        241
      ],
      "accounts": [
        {
          "name": "admin",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "scorer",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "settle",
      "discriminator": [
        175,
        42,
        185,
        87,
        144,
        131,
        102,
        212
      ],
      "accounts": [
        {
          "name": "scorer",
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "league",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  108,
                  101,
                  97,
                  103,
                  117,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "league.id",
                "account": "league"
              }
            ]
          }
        },
        {
          "name": "vault",
          "relations": [
            "league"
          ]
        }
      ],
      "args": [
        {
          "name": "resultsHash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "config",
      "discriminator": [
        155,
        12,
        170,
        224,
        30,
        250,
        204,
        130
      ]
    },
    {
      "name": "league",
      "discriminator": [
        65,
        23,
        216,
        206,
        217,
        174,
        87,
        182
      ]
    },
    {
      "name": "member",
      "discriminator": [
        54,
        19,
        162,
        21,
        29,
        166,
        17,
        198
      ]
    },
    {
      "name": "player",
      "discriminator": [
        205,
        222,
        112,
        7,
        165,
        155,
        206,
        218
      ]
    },
    {
      "name": "sgtClaim",
      "discriminator": [
        183,
        0,
        102,
        153,
        41,
        89,
        222,
        230
      ]
    }
  ],
  "events": [
    {
      "name": "leagueCreated",
      "discriminator": [
        179,
        29,
        55,
        122,
        26,
        184,
        110,
        126
      ]
    },
    {
      "name": "leagueSettled",
      "discriminator": [
        150,
        29,
        161,
        106,
        89,
        119,
        87,
        228
      ]
    },
    {
      "name": "memberJoined",
      "discriminator": [
        156,
        199,
        149,
        88,
        193,
        203,
        191,
        210
      ]
    },
    {
      "name": "scorePosted",
      "discriminator": [
        173,
        57,
        108,
        20,
        7,
        200,
        83,
        59
      ]
    },
    {
      "name": "seekerVerified",
      "discriminator": [
        143,
        134,
        122,
        166,
        9,
        159,
        244,
        124
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "notAdmin",
      "msg": "Only the Flexd admin can do this"
    },
    {
      "code": 6001,
      "name": "notScorer",
      "msg": "Only the Flexd scorer can do this"
    },
    {
      "code": 6002,
      "name": "nameTooLong",
      "msg": "Name is too long"
    },
    {
      "code": 6003,
      "name": "sectorTooLong",
      "msg": "Sector is too long"
    },
    {
      "code": 6004,
      "name": "badSchedule",
      "msg": "A league must end after it starts"
    },
    {
      "code": 6005,
      "name": "badKind",
      "msg": "Unknown league kind"
    },
    {
      "code": 6006,
      "name": "openLeagueNeedsAdmin",
      "msg": "Only the admin can create open leagues"
    },
    {
      "code": 6007,
      "name": "leagueEnded",
      "msg": "This league has ended"
    },
    {
      "code": 6008,
      "name": "leagueNotEnded",
      "msg": "This league has not ended yet"
    },
    {
      "code": 6009,
      "name": "alreadySettled",
      "msg": "This league is already settled"
    },
    {
      "code": 6010,
      "name": "notSettled",
      "msg": "This league is not settled yet"
    },
    {
      "code": 6011,
      "name": "leagueFull",
      "msg": "This league is full"
    },
    {
      "code": 6012,
      "name": "seekerRequired",
      "msg": "This league is for verified Seeker owners only"
    },
    {
      "code": 6013,
      "name": "badWinners",
      "msg": "Winner list is invalid"
    },
    {
      "code": 6014,
      "name": "notAWinner",
      "msg": "You are not a winner of this league"
    },
    {
      "code": 6015,
      "name": "alreadyClaimed",
      "msg": "Prize already claimed"
    },
    {
      "code": 6016,
      "name": "overflow",
      "msg": "Math overflow"
    }
  ],
  "types": [
    {
      "name": "config",
      "docs": [
        "Global settings. `scorer` is the Flexd scoring service key that posts",
        "CoinGecko-derived PnL and Seeker attestations."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "type": "pubkey"
          },
          {
            "name": "scorer",
            "type": "pubkey"
          },
          {
            "name": "leagueCount",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "createLeagueArgs",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "kind",
            "type": {
              "defined": {
                "name": "leagueKind"
              }
            }
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "sector",
            "type": "string"
          },
          {
            "name": "startsAt",
            "type": "i64"
          },
          {
            "name": "endsAt",
            "type": "i64"
          },
          {
            "name": "requiresSeeker",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "league",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "id",
            "type": "u64"
          },
          {
            "name": "creator",
            "type": "pubkey"
          },
          {
            "name": "kind",
            "type": {
              "defined": {
                "name": "leagueKind"
              }
            }
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "sector",
            "docs": [
              "CoinGecko category id for sector leagues, empty otherwise."
            ],
            "type": "string"
          },
          {
            "name": "startsAt",
            "type": "i64"
          },
          {
            "name": "endsAt",
            "type": "i64"
          },
          {
            "name": "requiresSeeker",
            "type": "bool"
          },
          {
            "name": "prizeMint",
            "type": "pubkey"
          },
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "memberCount",
            "type": "u32"
          },
          {
            "name": "maxMembers",
            "type": "u32"
          },
          {
            "name": "settled",
            "type": "bool"
          },
          {
            "name": "winners",
            "type": {
              "array": [
                "pubkey",
                3
              ]
            }
          },
          {
            "name": "payouts",
            "type": {
              "array": [
                "u64",
                3
              ]
            }
          },
          {
            "name": "claimed",
            "type": {
              "array": [
                "bool",
                3
              ]
            }
          },
          {
            "name": "resultsHash",
            "docs": [
              "sha256 of the final leaderboard the scorer published off-chain."
            ],
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "leagueCreated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "league",
            "type": "pubkey"
          },
          {
            "name": "id",
            "type": "u64"
          },
          {
            "name": "creator",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "leagueKind",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "global"
          },
          {
            "name": "friends"
          },
          {
            "name": "sector"
          }
        ]
      }
    },
    {
      "name": "leagueSettled",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "league",
            "type": "pubkey"
          },
          {
            "name": "winners",
            "type": {
              "array": [
                "pubkey",
                3
              ]
            }
          },
          {
            "name": "payouts",
            "type": {
              "array": [
                "u64",
                3
              ]
            }
          },
          {
            "name": "resultsHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          }
        ]
      }
    },
    {
      "name": "member",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "league",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "joinedAt",
            "type": "i64"
          },
          {
            "name": "pnlCents",
            "docs": [
              "PnL for this league window in USD cents (realized + unrealized delta)."
            ],
            "type": "i64"
          },
          {
            "name": "roiBps",
            "docs": [
              "PnL as a share of the money put to work, in basis points."
            ],
            "type": "i64"
          },
          {
            "name": "volumeCents",
            "type": "u64"
          },
          {
            "name": "trades",
            "type": "u32"
          },
          {
            "name": "dataHash",
            "docs": [
              "sha256 of the sorted trade tx hashes behind this score."
            ],
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "updatedAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "memberJoined",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "league",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "player",
      "docs": [
        "One per wallet. Seeker verification lives here so it carries across leagues."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "seekerVerified",
            "type": "bool"
          },
          {
            "name": "sgtMint",
            "type": "pubkey"
          },
          {
            "name": "verifiedAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "scoreArgs",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "pnlCents",
            "type": "i64"
          },
          {
            "name": "roiBps",
            "type": "i64"
          },
          {
            "name": "volumeCents",
            "type": "u64"
          },
          {
            "name": "trades",
            "type": "u32"
          },
          {
            "name": "dataHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          }
        ]
      }
    },
    {
      "name": "scorePosted",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "league",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "pnlCents",
            "type": "i64"
          },
          {
            "name": "dataHash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          }
        ]
      }
    },
    {
      "name": "seekerVerified",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "sgtMint",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "sgtClaim",
      "docs": [
        "One per Seeker Genesis Token. Its existence stops a single phone from",
        "verifying more than one wallet."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "sgtMint",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "configSeed",
      "type": "bytes",
      "value": "[99, 111, 110, 102, 105, 103]"
    },
    {
      "name": "leagueSeed",
      "type": "bytes",
      "value": "[108, 101, 97, 103, 117, 101]"
    },
    {
      "name": "memberSeed",
      "type": "bytes",
      "value": "[109, 101, 109, 98, 101, 114]"
    },
    {
      "name": "playerSeed",
      "type": "bytes",
      "value": "[112, 108, 97, 121, 101, 114]"
    },
    {
      "name": "sgtSeed",
      "type": "bytes",
      "value": "[115, 103, 116]"
    }
  ]
};
