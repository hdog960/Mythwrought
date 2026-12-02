// Builder 5 S13 independent coordinate-authored originals; provisional source-only reservation 7333110579.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
export const SPECS=Object.freeze([
  {
    "category": "house",
    "biome": "snow",
    "size": "large",
    "index": 11,
    "title": "Rimecedar Shieldwing Residence",
    "w": 61,
    "d": 53,
    "plan": "Compressed northern winter vestibule and study, very wide transverse divided living hall, tapered rear two-room wing",
    "roof": "steep",
    "skin": "pack1:004",
    "roofAsset": "pack3:025",
    "exteriorNotches": [
      [
        0,
        0,
        18,
        14
      ],
      [
        45,
        0,
        60,
        9
      ],
      [
        42,
        40,
        60,
        52
      ]
    ],
    "segments": [
      [
        33,
        2,
        33,
        15
      ],
      [
        2,
        16,
        59,
        16
      ],
      [
        17,
        17,
        17,
        37
      ],
      [
        41,
        17,
        41,
        37
      ],
      [
        2,
        38,
        59,
        38
      ],
      [
        26,
        39,
        26,
        50
      ]
    ],
    "entry": [
      26,
      1,
      "vestibule"
    ],
    "doors": [
      {
        "at": [
          33,
          1,
          8
        ],
        "from": "vestibule",
        "to": "study"
      },
      {
        "at": [
          26,
          1,
          16
        ],
        "from": "vestibule",
        "to": "great-hall"
      },
      {
        "at": [
          39,
          1,
          16
        ],
        "from": "study",
        "to": "great-hall"
      },
      {
        "at": [
          17,
          1,
          26
        ],
        "from": "west-work",
        "to": "great-hall"
      },
      {
        "at": [
          41,
          1,
          26
        ],
        "from": "great-hall",
        "to": "east-work"
      },
      {
        "at": [
          21,
          1,
          38
        ],
        "from": "great-hall",
        "to": "bedroom"
      },
      {
        "at": [
          35,
          1,
          38
        ],
        "from": "great-hall",
        "to": "winter-archive"
      },
      {
        "at": [
          26,
          1,
          46
        ],
        "from": "bedroom",
        "to": "winter-archive"
      }
    ],
    "rooms": [
      {
        "id": "vestibule",
        "min": [
          20,
          1,
          2
        ],
        "max": [
          33,
          4,
          16
        ]
      },
      {
        "id": "study",
        "min": [
          34,
          1,
          2
        ],
        "max": [
          44,
          4,
          16
        ]
      },
      {
        "id": "west-work",
        "min": [
          2,
          1,
          17
        ],
        "max": [
          17,
          4,
          38
        ]
      },
      {
        "id": "great-hall",
        "min": [
          18,
          1,
          17
        ],
        "max": [
          41,
          4,
          38
        ]
      },
      {
        "id": "east-work",
        "min": [
          42,
          1,
          17
        ],
        "max": [
          59,
          4,
          38
        ]
      },
      {
        "id": "bedroom",
        "min": [
          2,
          1,
          39
        ],
        "max": [
          26,
          4,
          51
        ]
      },
      {
        "id": "winter-archive",
        "min": [
          27,
          1,
          40
        ],
        "max": [
          41,
          4,
          51
        ]
      }
    ],
    "windows": [
      [
        24,
        1,
        "north"
      ],
      [
        39,
        1,
        "north"
      ],
      [
        19,
        7,
        "west"
      ],
      [
        44,
        6,
        "east"
      ],
      [
        1,
        26,
        "west"
      ],
      [
        59,
        27,
        "east"
      ],
      [
        1,
        45,
        "west"
      ],
      [
        41,
        46,
        "east"
      ],
      [
        12,
        51,
        "south"
      ],
      [
        34,
        51,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 24,
        "z": 6,
        "room": "vestibule",
        "asset": "pack4:059"
      },
      {
        "x": 38,
        "z": 8,
        "room": "study",
        "asset": "pack5:084"
      },
      {
        "x": 8,
        "z": 25,
        "room": "west-work",
        "asset": "pack4:057"
      },
      {
        "x": 29,
        "z": 37,
        "room": "great-hall",
        "asset": "pack4:064"
      },
      {
        "x": 49,
        "z": 25,
        "room": "east-work",
        "asset": "pack4:057"
      },
      {
        "x": 12,
        "z": 44,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 34,
        "z": 46,
        "room": "winter-archive",
        "asset": "pack5:084"
      }
    ],
    "courtyard": [
      29,
      25,
      31,
      27
    ],
    "roofWings": [
      {
        "name": "vestibule",
        "rect": [
          19,
          0,
          33,
          16
        ],
        "style": "long-gable",
        "raise": 2
      },
      {
        "name": "study",
        "rect": [
          34,
          0,
          60,
          16
        ],
        "style": "double-hill",
        "raise": 1
      },
      {
        "name": "west-work",
        "rect": [
          0,
          15,
          17,
          38
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "great-hall",
        "rect": [
          18,
          17,
          41,
          38
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "east-work",
        "rect": [
          42,
          17,
          60,
          39
        ],
        "style": "edge-rise",
        "raise": 0
      },
      {
        "name": "rear-sleep",
        "rect": [
          0,
          39,
          26,
          52
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "archive",
        "rect": [
          27,
          39,
          41,
          52
        ],
        "style": "step-front",
        "raise": 0
      }
    ],
    "posts": [
      25,
      39
    ],
    "detail": "Wide shield-like central hall, recessed asymmetric north shoulders, narrower rear, roof-open central winter court."
  },
  {
    "category": "house",
    "biome": "enchanted-forest",
    "size": "large",
    "index": 14,
    "title": "Elderwren Crooked Canopy Court",
    "w": 65,
    "d": 55,
    "plan": "Broad front pair of gathering rooms, left offset through-gallery linking two workshops and a narrowed eastern study, then a deep southwestern recess and rear twin living wings",
    "roof": "hip",
    "skin": "pack2:013",
    "roofAsset": "pack3:023",
    "exteriorNotches": [
      [
        0,
        17,
        15,
        33
      ],
      [
        48,
        19,
        64,
        30
      ],
      [
        0,
        43,
        22,
        54
      ]
    ],
    "segments": [
      [
        31,
        2,
        31,
        14
      ],
      [
        2,
        15,
        63,
        15
      ],
      [
        31,
        16,
        31,
        35
      ],
      [
        16,
        25,
        47,
        25
      ],
      [
        2,
        36,
        63,
        36
      ],
      [
        43,
        37,
        43,
        52
      ]
    ],
    "entry": [
      18,
      1,
      "west-gather"
    ],
    "doors": [
      {
        "at": [
          31,
          1,
          7
        ],
        "from": "west-gather",
        "to": "east-gather"
      },
      {
        "at": [
          24,
          1,
          15
        ],
        "from": "west-gather",
        "to": "west-study"
      },
      {
        "at": [
          40,
          1,
          15
        ],
        "from": "east-gather",
        "to": "east-study"
      },
      {
        "at": [
          31,
          1,
          20
        ],
        "from": "west-study",
        "to": "east-study"
      },
      {
        "at": [
          24,
          1,
          25
        ],
        "from": "west-study",
        "to": "west-craft"
      },
      {
        "at": [
          40,
          1,
          25
        ],
        "from": "east-study",
        "to": "east-craft"
      },
      {
        "at": [
          31,
          1,
          30
        ],
        "from": "west-craft",
        "to": "east-craft"
      },
      {
        "at": [
          28,
          1,
          36
        ],
        "from": "west-craft",
        "to": "bedroom"
      },
      {
        "at": [
          40,
          1,
          36
        ],
        "from": "east-craft",
        "to": "bedroom"
      },
      {
        "at": [
          43,
          1,
          45
        ],
        "from": "bedroom",
        "to": "archive"
      }
    ],
    "rooms": [
      {
        "id": "west-gather",
        "min": [
          2,
          1,
          2
        ],
        "max": [
          31,
          4,
          15
        ]
      },
      {
        "id": "east-gather",
        "min": [
          32,
          1,
          2
        ],
        "max": [
          63,
          4,
          15
        ]
      },
      {
        "id": "west-study",
        "min": [
          17,
          1,
          18
        ],
        "max": [
          31,
          4,
          25
        ]
      },
      {
        "id": "east-study",
        "min": [
          32,
          1,
          20
        ],
        "max": [
          47,
          4,
          25
        ]
      },
      {
        "id": "west-craft",
        "min": [
          17,
          1,
          26
        ],
        "max": [
          31,
          4,
          36
        ]
      },
      {
        "id": "east-craft",
        "min": [
          32,
          1,
          26
        ],
        "max": [
          47,
          4,
          36
        ]
      },
      {
        "id": "bedroom",
        "min": [
          24,
          1,
          44
        ],
        "max": [
          43,
          4,
          53
        ]
      },
      {
        "id": "archive",
        "min": [
          44,
          1,
          37
        ],
        "max": [
          63,
          4,
          53
        ]
      }
    ],
    "windows": [
      [
        12,
        1,
        "north"
      ],
      [
        50,
        1,
        "north"
      ],
      [
        1,
        8,
        "west"
      ],
      [
        63,
        8,
        "east"
      ],
      [
        16,
        21,
        "west"
      ],
      [
        47,
        22,
        "east"
      ],
      [
        16,
        28,
        "west"
      ],
      [
        47,
        27,
        "east"
      ],
      [
        23,
        47,
        "west"
      ],
      [
        63,
        46,
        "east"
      ],
      [
        29,
        53,
        "south"
      ],
      [
        54,
        53,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 12,
        "z": 7,
        "room": "west-gather",
        "asset": "pack4:059"
      },
      {
        "x": 50,
        "z": 7,
        "room": "east-gather",
        "asset": "pack5:084"
      },
      {
        "x": 21,
        "z": 21,
        "room": "west-study",
        "asset": "pack4:057"
      },
      {
        "x": 37,
        "z": 22,
        "room": "east-study",
        "asset": "pack5:084"
      },
      {
        "x": 24,
        "z": 35,
        "room": "west-craft",
        "asset": "pack4:064"
      },
      {
        "x": 37,
        "z": 29,
        "room": "east-craft",
        "asset": "pack4:057"
      },
      {
        "x": 31,
        "z": 48,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 53,
        "z": 46,
        "room": "archive",
        "asset": "pack5:084"
      }
    ],
    "courtyard": [
      34,
      31,
      36,
      33
    ],
    "roofWings": [
      {
        "name": "west-gather",
        "rect": [
          0,
          0,
          31,
          15
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "east-gather",
        "rect": [
          32,
          0,
          64,
          15
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "west-study",
        "rect": [
          16,
          16,
          31,
          25
        ],
        "style": "edge-rise",
        "raise": 0
      },
      {
        "name": "east-study",
        "rect": [
          32,
          16,
          64,
          25
        ],
        "style": "step-front",
        "raise": 1
      },
      {
        "name": "west-craft",
        "rect": [
          16,
          26,
          31,
          36
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "east-craft",
        "rect": [
          32,
          26,
          64,
          36
        ],
        "style": "long-gable",
        "raise": 0
      },
      {
        "name": "rear-sleep",
        "rect": [
          0,
          37,
          43,
          54
        ],
        "style": "edge-rise",
        "raise": 1
      },
      {
        "name": "archive",
        "rect": [
          44,
          37,
          64,
          54
        ],
        "style": "step-front",
        "raise": 0
      }
    ],
    "posts": [
      12,
      50
    ],
    "detail": "Deep opposed midbody notches plus a long southwestern recess; wide forward canopy and offset rear archive."
  }
]);
export function getBuilder5Session13NewHouses(){return SPECS.map(compileM2ArchitecturalSpec);}
