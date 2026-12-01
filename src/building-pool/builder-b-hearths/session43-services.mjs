// HB3 S43 original regional services, independent source-only coordinate plans.
// Legacy 1B schema is validated against its immutable protected source externally.
// No fishing, trade, harbor or settlement simulation, live registration or settlement.
const R=(id,x0,z0,x1,z1)=>({id,min:[x0,1,z0],max:[x1+1,5,z1+1]});
const Q=(from,to,x,z)=>({from,to,at:[x,1,z],passable:true,opening:'two-high-physical-opening'});
const key=p=>p.join(',');
const full={kind:'full-cell',bounds:[0,0,0,1,1,1]};
const specs=[
  {
    "category": "stable",
    "biome": "snow",
    "size": "large",
    "index": 2,
    "title": "Frostmane Double-Fan Stable",
    "w": 86,
    "h": 36,
    "d": 75,
    "program": "Broad northern intake and staggered transverse twin stall fans, narrow southern feed spur, offset sheltered grooming and tack courts",
    "wings": [
      {
        "r": [
          31,
          5,
          47,
          22
        ],
        "y": 13
      },
      {
        "r": [
          16,
          23,
          62,
          35
        ],
        "y": 16
      },
      {
        "r": [
          4,
          36,
          30,
          53
        ],
        "y": 20
      },
      {
        "r": [
          31,
          36,
          47,
          57
        ],
        "y": 12
      },
      {
        "r": [
          48,
          36,
          79,
          48
        ],
        "y": 17
      },
      {
        "r": [
          23,
          58,
          55,
          68
        ],
        "y": 11
      },
      {
        "r": [
          4,
          14,
          15,
          29
        ],
        "y": 10
      },
      {
        "r": [
          63,
          23,
          76,
          34
        ],
        "y": 10
      }
    ],
    "walls": [
      [
        "z",
        22,
        32,
        46,
        [
          39
        ]
      ],
      [
        "x",
        30,
        24,
        34,
        [
          29
        ]
      ],
      [
        "x",
        48,
        24,
        34,
        [
          29
        ]
      ],
      [
        "z",
        35,
        17,
        29,
        [
          23
        ]
      ],
      [
        "z",
        35,
        32,
        46,
        [
          39
        ]
      ],
      [
        "z",
        35,
        49,
        61,
        [
          55
        ]
      ],
      [
        "z",
        57,
        32,
        46,
        [
          39
        ]
      ],
      [
        "x",
        16,
        24,
        28,
        [
          26
        ]
      ],
      [
        "x",
        62,
        24,
        33,
        [
          29
        ]
      ]
    ],
    "rooms": [
      {
        "id": "intake",
        "min": [
          32,
          1,
          6
        ],
        "max": [
          47,
          5,
          22
        ]
      },
      {
        "id": "west-gallery",
        "min": [
          17,
          1,
          24
        ],
        "max": [
          30,
          5,
          35
        ]
      },
      {
        "id": "central",
        "min": [
          31,
          1,
          23
        ],
        "max": [
          48,
          5,
          35
        ]
      },
      {
        "id": "east-gallery",
        "min": [
          49,
          1,
          24
        ],
        "max": [
          62,
          5,
          35
        ]
      },
      {
        "id": "west-stalls",
        "min": [
          5,
          1,
          36
        ],
        "max": [
          30,
          5,
          53
        ]
      },
      {
        "id": "feed-spine",
        "min": [
          32,
          1,
          36
        ],
        "max": [
          47,
          5,
          57
        ]
      },
      {
        "id": "east-stalls",
        "min": [
          49,
          1,
          36
        ],
        "max": [
          79,
          5,
          48
        ]
      },
      {
        "id": "feed-court",
        "min": [
          24,
          1,
          58
        ],
        "max": [
          55,
          5,
          68
        ]
      },
      {
        "id": "tack",
        "min": [
          5,
          1,
          15
        ],
        "max": [
          16,
          5,
          29
        ]
      },
      {
        "id": "groom",
        "min": [
          63,
          1,
          24
        ],
        "max": [
          76,
          5,
          34
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "intake",
        "at": [
          39,
          1,
          5
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "intake",
        "to": "central",
        "at": [
          39,
          1,
          22
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "central",
        "to": "west-gallery",
        "at": [
          30,
          1,
          29
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "central",
        "to": "east-gallery",
        "at": [
          48,
          1,
          29
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-gallery",
        "to": "west-stalls",
        "at": [
          23,
          1,
          35
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "central",
        "to": "feed-spine",
        "at": [
          39,
          1,
          35
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-gallery",
        "to": "east-stalls",
        "at": [
          55,
          1,
          35
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "feed-spine",
        "to": "feed-court",
        "at": [
          39,
          1,
          57
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-gallery",
        "to": "tack",
        "at": [
          16,
          1,
          26
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-gallery",
        "to": "groom",
        "at": [
          62,
          1,
          29
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        33,
        5,
        "north"
      ],
      [
        45,
        5,
        "north"
      ],
      [
        31,
        12,
        "west"
      ],
      [
        47,
        14,
        "east"
      ],
      [
        4,
        18,
        "west"
      ],
      [
        4,
        25,
        "west"
      ],
      [
        8,
        14,
        "north"
      ],
      [
        20,
        23,
        "north"
      ],
      [
        55,
        23,
        "north"
      ],
      [
        76,
        28,
        "east"
      ],
      [
        4,
        40,
        "west"
      ],
      [
        4,
        49,
        "west"
      ],
      [
        12,
        53,
        "south"
      ],
      [
        25,
        53,
        "south"
      ],
      [
        12,
        36,
        "north"
      ],
      [
        79,
        40,
        "east"
      ],
      [
        79,
        45,
        "east"
      ],
      [
        70,
        36,
        "north"
      ],
      [
        57,
        48,
        "south"
      ],
      [
        70,
        48,
        "south"
      ],
      [
        31,
        55,
        "west"
      ],
      [
        47,
        54,
        "east"
      ],
      [
        23,
        63,
        "west"
      ],
      [
        55,
        63,
        "east"
      ],
      [
        30,
        68,
        "south"
      ],
      [
        47,
        68,
        "south"
      ]
    ],
    "posts": [
      [
        34,
        10
      ],
      [
        44,
        16
      ],
      [
        20,
        26
      ],
      [
        27,
        31
      ],
      [
        34,
        26
      ],
      [
        44,
        31
      ],
      [
        51,
        26
      ],
      [
        59,
        31
      ],
      [
        8,
        40
      ],
      [
        17,
        40
      ],
      [
        26,
        40
      ],
      [
        8,
        48
      ],
      [
        17,
        48
      ],
      [
        26,
        48
      ],
      [
        34,
        41
      ],
      [
        44,
        46
      ],
      [
        34,
        53
      ],
      [
        52,
        40
      ],
      [
        62,
        40
      ],
      [
        74,
        40
      ],
      [
        52,
        45
      ],
      [
        63,
        45
      ],
      [
        74,
        45
      ],
      [
        27,
        61
      ],
      [
        34,
        65
      ],
      [
        44,
        61
      ],
      [
        51,
        65
      ],
      [
        8,
        18
      ],
      [
        12,
        24
      ],
      [
        66,
        26
      ],
      [
        72,
        31
      ]
    ],
    "fixtures": [
      [
        39,
        13,
        "intake-bench",
        "pack4:059"
      ],
      [
        23,
        29,
        "west-table",
        "pack4:058"
      ],
      [
        39,
        29,
        "central-table",
        "pack4:058"
      ],
      [
        55,
        29,
        "east-table",
        "pack4:058"
      ],
      [
        16,
        44,
        "west-stall-rack",
        "pack4:057"
      ],
      [
        39,
        45,
        "feed-rack",
        "pack4:057"
      ],
      [
        63,
        43,
        "east-stall-rack",
        "pack4:057"
      ],
      [
        39,
        62,
        "feed-table",
        "pack4:058"
      ],
      [
        10,
        21,
        "tack-rack",
        "pack4:057"
      ],
      [
        69,
        29,
        "groom-rack",
        "pack4:057"
      ]
    ]
  },
  {
    "category": "harbor-office",
    "biome": "mountain",
    "size": "large",
    "index": 4,
    "title": "Cragquay Stepped Customs Court",
    "w": 86,
    "h": 38,
    "d": 76,
    "program": "Ascending diagonal chain of three customs halls with broad southern inspection court, high eastern records wing and west bonded stores; inert trade services",
    "wings": [
      {
        "r": [
          7,
          45,
          29,
          63
        ],
        "y": 12
      },
      {
        "r": [
          30,
          38,
          45,
          58
        ],
        "y": 16
      },
      {
        "r": [
          46,
          28,
          62,
          48
        ],
        "y": 21
      },
      {
        "r": [
          63,
          12,
          78,
          35
        ],
        "y": 25
      },
      {
        "r": [
          24,
          19,
          45,
          37
        ],
        "y": 11
      },
      {
        "r": [
          5,
          28,
          23,
          42
        ],
        "y": 10
      },
      {
        "r": [
          46,
          49,
          69,
          65
        ],
        "y": 13
      },
      {
        "r": [
          30,
          59,
          45,
          70
        ],
        "y": 9
      }
    ],
    "walls": [
      [
        "x",
        29,
        46,
        57,
        [
          51
        ]
      ],
      [
        "x",
        45,
        39,
        47,
        [
          43
        ]
      ],
      [
        "x",
        62,
        29,
        34,
        [
          31
        ]
      ],
      [
        "z",
        38,
        31,
        44,
        [
          38
        ]
      ],
      [
        "x",
        24,
        29,
        36,
        [
          33
        ]
      ],
      [
        "z",
        48,
        47,
        61,
        [
          54
        ]
      ],
      [
        "z",
        58,
        31,
        44,
        [
          38
        ]
      ]
    ],
    "rooms": [
      {
        "id": "inspection",
        "min": [
          8,
          1,
          46
        ],
        "max": [
          29,
          5,
          63
        ]
      },
      {
        "id": "lower-ledger",
        "min": [
          30,
          1,
          39
        ],
        "max": [
          45,
          5,
          58
        ]
      },
      {
        "id": "upper-ledger",
        "min": [
          46,
          1,
          29
        ],
        "max": [
          62,
          5,
          48
        ]
      },
      {
        "id": "archive",
        "min": [
          63,
          1,
          13
        ],
        "max": [
          78,
          5,
          35
        ]
      },
      {
        "id": "chart-court",
        "min": [
          25,
          1,
          20
        ],
        "max": [
          45,
          5,
          38
        ]
      },
      {
        "id": "bonded-store",
        "min": [
          6,
          1,
          29
        ],
        "max": [
          24,
          5,
          42
        ]
      },
      {
        "id": "cargo-check",
        "min": [
          47,
          1,
          49
        ],
        "max": [
          69,
          5,
          65
        ]
      },
      {
        "id": "dispatch",
        "min": [
          31,
          1,
          59
        ],
        "max": [
          45,
          5,
          70
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "inspection",
        "at": [
          7,
          1,
          53
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "inspection",
        "to": "lower-ledger",
        "at": [
          29,
          1,
          51
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "lower-ledger",
        "to": "upper-ledger",
        "at": [
          45,
          1,
          43
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "upper-ledger",
        "to": "archive",
        "at": [
          62,
          1,
          31
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "lower-ledger",
        "to": "chart-court",
        "at": [
          38,
          1,
          38
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "chart-court",
        "to": "bonded-store",
        "at": [
          24,
          1,
          33
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "upper-ledger",
        "to": "cargo-check",
        "at": [
          54,
          1,
          48
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "lower-ledger",
        "to": "dispatch",
        "at": [
          38,
          1,
          58
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        7,
        48,
        "west"
      ],
      [
        7,
        59,
        "west"
      ],
      [
        14,
        63,
        "south"
      ],
      [
        24,
        63,
        "south"
      ],
      [
        15,
        45,
        "north"
      ],
      [
        23,
        45,
        "north"
      ],
      [
        30,
        40,
        "west"
      ],
      [
        49,
        28,
        "north"
      ],
      [
        57,
        28,
        "north"
      ],
      [
        62,
        41,
        "east"
      ],
      [
        63,
        16,
        "west"
      ],
      [
        70,
        12,
        "north"
      ],
      [
        75,
        12,
        "north"
      ],
      [
        78,
        18,
        "east"
      ],
      [
        78,
        29,
        "east"
      ],
      [
        70,
        35,
        "south"
      ],
      [
        24,
        23,
        "west"
      ],
      [
        32,
        19,
        "north"
      ],
      [
        41,
        19,
        "north"
      ],
      [
        5,
        32,
        "west"
      ],
      [
        5,
        39,
        "west"
      ],
      [
        12,
        28,
        "north"
      ],
      [
        19,
        28,
        "north"
      ],
      [
        12,
        42,
        "south"
      ],
      [
        19,
        42,
        "south"
      ],
      [
        69,
        53,
        "east"
      ],
      [
        69,
        61,
        "east"
      ],
      [
        52,
        65,
        "south"
      ],
      [
        62,
        65,
        "south"
      ],
      [
        30,
        66,
        "west"
      ],
      [
        36,
        70,
        "south"
      ],
      [
        45,
        66,
        "east"
      ]
    ],
    "posts": [
      [
        11,
        49
      ],
      [
        20,
        49
      ],
      [
        25,
        56
      ],
      [
        11,
        59
      ],
      [
        20,
        59
      ],
      [
        33,
        41
      ],
      [
        41,
        46
      ],
      [
        34,
        53
      ],
      [
        41,
        55
      ],
      [
        49,
        32
      ],
      [
        58,
        34
      ],
      [
        49,
        43
      ],
      [
        58,
        43
      ],
      [
        66,
        16
      ],
      [
        74,
        17
      ],
      [
        66,
        25
      ],
      [
        74,
        31
      ],
      [
        28,
        23
      ],
      [
        38,
        23
      ],
      [
        28,
        32
      ],
      [
        40,
        32
      ],
      [
        9,
        31
      ],
      [
        19,
        31
      ],
      [
        9,
        39
      ],
      [
        19,
        39
      ],
      [
        49,
        53
      ],
      [
        59,
        53
      ],
      [
        65,
        61
      ],
      [
        49,
        61
      ],
      [
        34,
        62
      ],
      [
        41,
        67
      ]
    ],
    "fixtures": [
      [
        18,
        54,
        "inspection-table",
        "pack4:058"
      ],
      [
        37,
        49,
        "lower-ledger",
        "pack4:058"
      ],
      [
        54,
        37,
        "upper-ledger",
        "pack4:058"
      ],
      [
        70,
        23,
        "archive-rack",
        "pack4:057"
      ],
      [
        34,
        28,
        "chart-rack",
        "pack4:057"
      ],
      [
        14,
        35,
        "bonded-rack",
        "pack4:057"
      ],
      [
        57,
        57,
        "cargo-table",
        "pack4:058"
      ],
      [
        38,
        64,
        "dispatch-bench",
        "pack4:059"
      ]
    ]
  },
  {
    "category": "lighthouse",
    "biome": "mountain",
    "size": "large",
    "index": 4,
    "title": "Skyquartz Twin-Ridge Signal House",
    "w": 86,
    "h": 46,
    "d": 78,
    "program": "Two separated ridge towers attached to a long west-east bridge hall; three offset keeper courts and narrow northern records spur; unlit inert signals",
    "wings": [
      {
        "r": [
          5,
          26,
          25,
          45
        ],
        "y": 31
      },
      {
        "r": [
          26,
          31,
          59,
          40
        ],
        "y": 13
      },
      {
        "r": [
          60,
          22,
          78,
          49
        ],
        "y": 39
      },
      {
        "r": [
          29,
          10,
          43,
          30
        ],
        "y": 15
      },
      {
        "r": [
          44,
          41,
          58,
          61
        ],
        "y": 11
      },
      {
        "r": [
          12,
          46,
          25,
          62
        ],
        "y": 16
      },
      {
        "r": [
          60,
          50,
          75,
          68
        ],
        "y": 17
      },
      {
        "r": [
          9,
          12,
          22,
          25
        ],
        "y": 10
      }
    ],
    "walls": [
      [
        "x",
        25,
        32,
        39,
        [
          35
        ]
      ],
      [
        "x",
        43,
        32,
        39,
        [
          35
        ]
      ],
      [
        "x",
        59,
        32,
        39,
        [
          35
        ]
      ],
      [
        "z",
        31,
        30,
        42,
        [
          36
        ]
      ],
      [
        "z",
        40,
        45,
        57,
        [
          51
        ]
      ],
      [
        "z",
        45,
        13,
        24,
        [
          19
        ]
      ],
      [
        "z",
        49,
        61,
        74,
        [
          68
        ]
      ],
      [
        "z",
        26,
        10,
        21,
        [
          16
        ]
      ]
    ],
    "rooms": [
      {
        "id": "west-tower",
        "min": [
          6,
          1,
          27
        ],
        "max": [
          25,
          5,
          45
        ]
      },
      {
        "id": "west-bridge",
        "min": [
          26,
          1,
          32
        ],
        "max": [
          43,
          5,
          40
        ]
      },
      {
        "id": "east-bridge",
        "min": [
          44,
          1,
          32
        ],
        "max": [
          59,
          5,
          40
        ]
      },
      {
        "id": "east-tower",
        "min": [
          60,
          1,
          23
        ],
        "max": [
          78,
          5,
          49
        ]
      },
      {
        "id": "north-records",
        "min": [
          30,
          1,
          11
        ],
        "max": [
          43,
          5,
          31
        ]
      },
      {
        "id": "central-keeper",
        "min": [
          45,
          1,
          41
        ],
        "max": [
          58,
          5,
          61
        ]
      },
      {
        "id": "west-keeper",
        "min": [
          13,
          1,
          46
        ],
        "max": [
          25,
          5,
          62
        ]
      },
      {
        "id": "east-keeper",
        "min": [
          61,
          1,
          50
        ],
        "max": [
          75,
          5,
          68
        ]
      },
      {
        "id": "arrival",
        "min": [
          10,
          1,
          13
        ],
        "max": [
          22,
          5,
          26
        ]
      }
    ],
    "portals": [
      {
        "from": "outside",
        "to": "arrival",
        "at": [
          16,
          1,
          12
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "arrival",
        "to": "west-tower",
        "at": [
          16,
          1,
          26
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-tower",
        "to": "west-bridge",
        "at": [
          25,
          1,
          35
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-bridge",
        "to": "east-bridge",
        "at": [
          43,
          1,
          35
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-bridge",
        "to": "east-tower",
        "at": [
          59,
          1,
          35
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-bridge",
        "to": "north-records",
        "at": [
          36,
          1,
          31
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-bridge",
        "to": "central-keeper",
        "at": [
          51,
          1,
          40
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "west-tower",
        "to": "west-keeper",
        "at": [
          19,
          1,
          45
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      },
      {
        "from": "east-tower",
        "to": "east-keeper",
        "at": [
          68,
          1,
          49
        ],
        "passable": true,
        "opening": "two-high-physical-opening"
      }
    ],
    "windows": [
      [
        5,
        30,
        "west"
      ],
      [
        5,
        40,
        "west"
      ],
      [
        8,
        26,
        "north"
      ],
      [
        24,
        26,
        "north"
      ],
      [
        5,
        35,
        "west"
      ],
      [
        8,
        45,
        "south"
      ],
      [
        25,
        29,
        "east"
      ],
      [
        28,
        40,
        "south"
      ],
      [
        38,
        40,
        "south"
      ],
      [
        46,
        31,
        "north"
      ],
      [
        55,
        31,
        "north"
      ],
      [
        60,
        25,
        "west"
      ],
      [
        60,
        46,
        "west"
      ],
      [
        64,
        22,
        "north"
      ],
      [
        73,
        22,
        "north"
      ],
      [
        78,
        29,
        "east"
      ],
      [
        78,
        40,
        "east"
      ],
      [
        78,
        47,
        "east"
      ],
      [
        29,
        14,
        "west"
      ],
      [
        29,
        24,
        "west"
      ],
      [
        34,
        10,
        "north"
      ],
      [
        40,
        10,
        "north"
      ],
      [
        43,
        15,
        "east"
      ],
      [
        43,
        25,
        "east"
      ],
      [
        44,
        46,
        "west"
      ],
      [
        44,
        56,
        "west"
      ],
      [
        49,
        61,
        "south"
      ],
      [
        55,
        61,
        "south"
      ],
      [
        12,
        50,
        "west"
      ],
      [
        12,
        58,
        "west"
      ],
      [
        17,
        62,
        "south"
      ],
      [
        25,
        54,
        "east"
      ],
      [
        60,
        55,
        "west"
      ],
      [
        75,
        55,
        "east"
      ],
      [
        75,
        64,
        "east"
      ],
      [
        65,
        68,
        "south"
      ],
      [
        71,
        68,
        "south"
      ],
      [
        9,
        17,
        "west"
      ],
      [
        22,
        17,
        "east"
      ],
      [
        11,
        12,
        "north"
      ],
      [
        21,
        12,
        "north"
      ]
    ],
    "posts": [
      [
        8,
        29
      ],
      [
        19,
        29
      ],
      [
        8,
        39
      ],
      [
        19,
        41
      ],
      [
        29,
        34
      ],
      [
        39,
        37
      ],
      [
        47,
        34
      ],
      [
        55,
        37
      ],
      [
        63,
        26
      ],
      [
        74,
        26
      ],
      [
        63,
        39
      ],
      [
        74,
        45
      ],
      [
        32,
        14
      ],
      [
        40,
        18
      ],
      [
        32,
        25
      ],
      [
        40,
        26
      ],
      [
        47,
        45
      ],
      [
        55,
        48
      ],
      [
        47,
        56
      ],
      [
        55,
        58
      ],
      [
        15,
        49
      ],
      [
        22,
        53
      ],
      [
        16,
        58
      ],
      [
        22,
        59
      ],
      [
        63,
        53
      ],
      [
        71,
        55
      ],
      [
        63,
        64
      ],
      [
        71,
        64
      ],
      [
        12,
        16
      ],
      [
        19,
        22
      ],
      [
        43,
        31
      ]
    ],
    "fixtures": [
      [
        15,
        35,
        "west-signal-rack",
        "pack4:057"
      ],
      [
        34,
        35,
        "bridge-bench",
        "pack4:059"
      ],
      [
        51,
        35,
        "bridge-table",
        "pack4:058"
      ],
      [
        68,
        35,
        "east-signal-rack",
        "pack4:057"
      ],
      [
        36,
        20,
        "chart-rack",
        "pack4:057"
      ],
      [
        51,
        51,
        "keeper-table",
        "pack4:058"
      ],
      [
        19,
        54,
        "west-keeper-rack",
        "pack4:057"
      ],
      [
        68,
        59,
        "east-keeper-rack",
        "pack4:057"
      ],
      [
        16,
        19,
        "arrival-bench",
        "pack4:059"
      ]
    ]
  }
];
function build(s){
 const foot=new Set(),map=new Map(),roofs=new Map(),k=(x,z)=>x+','+z,has=(x,z)=>foot.has(k(x,z));
 const put=(x,y,z,role,asset='live:wood',orientation='none',extra={})=>{const at=[x,y,z],id=key(at);if(at.some((n,i)=>!Number.isInteger(n)||n<0||n>=[s.w,s.h,s.d][i])||map.has(id))throw Error('Invalid occupied cell '+id);map.set(id,{at,role,asset,orientation,occupancy:asset.startsWith('live:')?full:{kind:'unresolved',bounds:null,reason:'Physical producer, mount, load and live acceptance pending'},...extra});};
 const clear=(x,y,z)=>!map.has(key([x,y,z])),cut=(x,y,z)=>map.delete(key([x,y,z]));
 for(const {r:[a,b,c,d]} of s.wings)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)foot.add(k(x,z));
 for(const q of foot){const [x,z]=q.split(',').map(Number);put(x,0,z,'foundation','live:stone');if(!has(x-1,z)||!has(x+1,z)||!has(x,z-1)||!has(x,z+1))for(let y=1;y<=5;y++)put(x,y,z,'wall','live:wood');}
 for(const [axis,f,a,b,gaps] of s.walls)for(let n=a;n<=b;n++){const x=axis==='x'?f:n,z=axis==='z'?f:n;if(!has(x,z)||gaps.includes(n))continue;for(let y=1;y<=4;y++)if(clear(x,y,z))put(x,y,z,'partition');}
 for(const p of s.portals){const [x,,z]=p.at;if(!has(x,z))throw Error('Portal outside floor');for(const y of [1,2])cut(x,y,z);}
 for(const [x,z,dir] of s.windows){const wall=map.get(key([x,2,z]));if(wall?.role!=='wall')throw Error('Window lacks actual exterior '+k(x,z));cut(x,2,z);put(x,2,z,'window','pack4:030',dir,{verticalOpening:true});}
 for(const {r:[a,b,c,d],y:base} of s.wings)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){const y=base+Math.floor(Math.min(x-a,c-x,z-b,d-z)/5);roofs.set(k(x,z),Math.max(roofs.get(k(x,z))??0,y));}
 for(const [q,y] of roofs){const [x,z]=q.split(',').map(Number);put(x,y-1,z,'support','live:wood','none',{roofBacking:true});put(x,y,z,'roof','pack3:026','north');}
 for(const [x,z] of s.posts){const y=roofs.get(k(x,z));if(!y)throw Error('Post outside roof');for(let j=1;j<y;j++)if(clear(x,j,z))put(x,j,z,'support','live:wood','none',{groundedPost:true});}
 for(const [x,z,purpose,asset] of s.fixtures){if(!has(x,z)||!clear(x,1,z)||!clear(x,2,z))throw Error('Fixture blocked '+k(x,z));put(x,1,z,'furnishing',asset,'north',{purpose,inert:true});}
 const walkable=[];for(const q of foot){const [x,z]=q.split(',').map(Number);if(clear(x,1,z)&&clear(x,2,z))walkable.push([x,1,z]);}
 const dependencies=[...new Set([...map.values()].filter(p=>!p.asset.startsWith('live:')).map(p=>p.asset))].sort().map(asset=>({asset,status:'unresolved',requires:['exact producer visible/collision bounds and orientation','mount, structural load and schema-1 live acceptance']}));
 return {schema:'mythwrought.building-pool.roadmap-1.v1',id:'r1:'+s.category+':'+s.biome+':'+s.size+':'+String(s.index).padStart(3,'0'),category:s.category,biome:s.biome,size:s.size,index:s.index,title:s.title,status:'candidate',frame:'local-x-east-y-up-z-south',footprint:{width:s.w,height:s.h,depth:s.d},placements:[...map.values()],walkable,rooms:s.rooms,portals:s.portals,dependencies,footprintReservations:[],architecturalIdentity:{program:s.program,designMethod:'fixed coordinate original regional service',structuralApproval:false,weatherproofApproval:false,creatorApproval:false,sourceWings:s.wings},worldPlacement:false,liveIntegration:false};
}
export function getHearthsSession43Services(){return specs.map(build);}
