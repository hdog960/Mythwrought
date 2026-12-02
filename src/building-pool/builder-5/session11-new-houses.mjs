// Builder 5 S11 independent coordinate-authored originals; provisional source-only reservation 7330685755.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
export const SPECS=Object.freeze([
  {
    "category": "house",
    "biome": "snow",
    "size": "medium",
    "index": 16,
    "title": "Frostlarch Bent Winter Hall",
    "w": 54,
    "d": 44,
    "plan": "Narrow twin front chambers opening onto a broad winter hall and flanking workshops, with an offset southeastern two-room sleeping wing",
    "roof": "steep",
    "skin": "pack1:004",
    "roofAsset": "pack3:025",
    "exteriorNotches": [
      [
        0,
        0,
        14,
        12
      ],
      [
        38,
        0,
        53,
        16
      ],
      [
        0,
        31,
        22,
        43
      ]
    ],
    "segments": [
      [
        26,
        2,
        26,
        16
      ],
      [
        2,
        17,
        52,
        17
      ],
      [
        16,
        18,
        16,
        29
      ],
      [
        36,
        18,
        36,
        29
      ],
      [
        2,
        30,
        52,
        30
      ],
      [
        37,
        31,
        37,
        41
      ]
    ],
    "entry": [
      22,
      1,
      "arrival"
    ],
    "doors": [
      {
        "at": [
          26,
          1,
          8
        ],
        "from": "arrival",
        "to": "snow-room"
      },
      {
        "at": [
          22,
          1,
          17
        ],
        "from": "arrival",
        "to": "winter-hall"
      },
      {
        "at": [
          32,
          1,
          17
        ],
        "from": "snow-room",
        "to": "winter-hall"
      },
      {
        "at": [
          16,
          1,
          23
        ],
        "from": "west-work",
        "to": "winter-hall"
      },
      {
        "at": [
          36,
          1,
          23
        ],
        "from": "winter-hall",
        "to": "east-work"
      },
      {
        "at": [
          28,
          1,
          30
        ],
        "from": "winter-hall",
        "to": "bedroom"
      },
      {
        "at": [
          44,
          1,
          30
        ],
        "from": "east-work",
        "to": "store"
      },
      {
        "at": [
          37,
          1,
          36
        ],
        "from": "bedroom",
        "to": "store"
      }
    ],
    "rooms": [
      {
        "id": "arrival",
        "min": [
          16,
          1,
          2
        ],
        "max": [
          26,
          4,
          17
        ]
      },
      {
        "id": "snow-room",
        "min": [
          27,
          1,
          2
        ],
        "max": [
          37,
          4,
          17
        ]
      },
      {
        "id": "west-work",
        "min": [
          2,
          1,
          18
        ],
        "max": [
          16,
          4,
          30
        ]
      },
      {
        "id": "winter-hall",
        "min": [
          17,
          1,
          18
        ],
        "max": [
          36,
          4,
          30
        ]
      },
      {
        "id": "east-work",
        "min": [
          37,
          1,
          18
        ],
        "max": [
          52,
          4,
          30
        ]
      },
      {
        "id": "bedroom",
        "min": [
          24,
          1,
          31
        ],
        "max": [
          37,
          4,
          42
        ]
      },
      {
        "id": "store",
        "min": [
          38,
          1,
          31
        ],
        "max": [
          52,
          4,
          42
        ]
      }
    ],
    "windows": [
      [
        19,
        1,
        "north"
      ],
      [
        32,
        1,
        "north"
      ],
      [
        15,
        5,
        "west"
      ],
      [
        37,
        6,
        "east"
      ],
      [
        1,
        22,
        "west"
      ],
      [
        52,
        23,
        "east"
      ],
      [
        23,
        36,
        "west"
      ],
      [
        52,
        36,
        "east"
      ],
      [
        27,
        42,
        "south"
      ],
      [
        44,
        42,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 20,
        "z": 6,
        "room": "arrival",
        "asset": "pack4:059"
      },
      {
        "x": 32,
        "z": 8,
        "room": "snow-room",
        "asset": "pack5:084"
      },
      {
        "x": 7,
        "z": 24,
        "room": "west-work",
        "asset": "pack4:057"
      },
      {
        "x": 28,
        "z": 29,
        "room": "winter-hall",
        "asset": "pack4:064"
      },
      {
        "x": 44,
        "z": 25,
        "room": "east-work",
        "asset": "pack4:057"
      },
      {
        "x": 29,
        "z": 34,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 45,
        "z": 37,
        "room": "store",
        "asset": "pack5:084"
      }
    ],
    "roofWings": [
      {
        "name": "arrival",
        "rect": [
          15,
          0,
          26,
          17
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "snow-room",
        "rect": [
          27,
          0,
          37,
          17
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "west-work",
        "rect": [
          0,
          13,
          16,
          30
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "winter-hall",
        "rect": [
          17,
          18,
          36,
          30
        ],
        "style": "edge-rise",
        "raise": 2
      },
      {
        "name": "east-work",
        "rect": [
          37,
          17,
          53,
          30
        ],
        "style": "double-hill",
        "raise": 0
      },
      {
        "name": "sleep-wing",
        "rect": [
          23,
          31,
          37,
          43
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "store-wing",
        "rect": [
          38,
          31,
          53,
          43
        ],
        "style": "step-front",
        "raise": 0
      }
    ],
    "posts": [
      19,
      32
    ],
    "detail": "Asymmetric three recesses form a narrow northern stem and offset rear winter wing."
  },
  {
    "category": "house",
    "biome": "enchanted-forest",
    "size": "medium",
    "index": 19,
    "title": "Wispwillow Twin-Gallery House",
    "w": 55,
    "d": 46,
    "plan": "Wide paired front galleries, narrowed central passage with four work chambers, then a broad rear hall and offset sleeping wing",
    "roof": "hip",
    "skin": "pack2:013",
    "roofAsset": "pack3:023",
    "exteriorNotches": [
      [
        0,
        14,
        13,
        30
      ],
      [
        43,
        14,
        54,
        27
      ],
      [
        0,
        35,
        18,
        45
      ]
    ],
    "segments": [
      [
        28,
        2,
        28,
        12
      ],
      [
        2,
        13,
        53,
        13
      ],
      [
        28,
        14,
        28,
        31
      ],
      [
        14,
        22,
        42,
        22
      ],
      [
        2,
        32,
        53,
        32
      ],
      [
        36,
        33,
        36,
        43
      ]
    ],
    "entry": [
      21,
      1,
      "west-gallery"
    ],
    "doors": [
      {
        "at": [
          28,
          1,
          7
        ],
        "from": "west-gallery",
        "to": "east-gallery"
      },
      {
        "at": [
          20,
          1,
          13
        ],
        "from": "west-gallery",
        "to": "west-study"
      },
      {
        "at": [
          35,
          1,
          13
        ],
        "from": "east-gallery",
        "to": "east-study"
      },
      {
        "at": [
          28,
          1,
          18
        ],
        "from": "west-study",
        "to": "east-study"
      },
      {
        "at": [
          20,
          1,
          22
        ],
        "from": "west-study",
        "to": "west-craft"
      },
      {
        "at": [
          35,
          1,
          22
        ],
        "from": "east-study",
        "to": "east-craft"
      },
      {
        "at": [
          28,
          1,
          27
        ],
        "from": "west-craft",
        "to": "east-craft"
      },
      {
        "at": [
          25,
          1,
          32
        ],
        "from": "west-craft",
        "to": "bedroom"
      },
      {
        "at": [
          39,
          1,
          32
        ],
        "from": "east-craft",
        "to": "archive"
      },
      {
        "at": [
          36,
          1,
          39
        ],
        "from": "bedroom",
        "to": "archive"
      }
    ],
    "rooms": [
      {
        "id": "west-gallery",
        "min": [
          2,
          1,
          2
        ],
        "max": [
          28,
          4,
          13
        ]
      },
      {
        "id": "east-gallery",
        "min": [
          29,
          1,
          2
        ],
        "max": [
          53,
          4,
          13
        ]
      },
      {
        "id": "west-study",
        "min": [
          15,
          1,
          14
        ],
        "max": [
          28,
          4,
          22
        ]
      },
      {
        "id": "east-study",
        "min": [
          29,
          1,
          14
        ],
        "max": [
          42,
          4,
          22
        ]
      },
      {
        "id": "west-craft",
        "min": [
          15,
          1,
          23
        ],
        "max": [
          28,
          4,
          32
        ]
      },
      {
        "id": "east-craft",
        "min": [
          29,
          1,
          23
        ],
        "max": [
          42,
          4,
          32
        ]
      },
      {
        "id": "bedroom",
        "min": [
          20,
          1,
          33
        ],
        "max": [
          36,
          4,
          44
        ]
      },
      {
        "id": "archive",
        "min": [
          37,
          1,
          33
        ],
        "max": [
          53,
          4,
          44
        ]
      }
    ],
    "windows": [
      [
        9,
        1,
        "north"
      ],
      [
        43,
        1,
        "north"
      ],
      [
        1,
        7,
        "west"
      ],
      [
        53,
        7,
        "east"
      ],
      [
        14,
        18,
        "west"
      ],
      [
        42,
        18,
        "east"
      ],
      [
        14,
        26,
        "west"
      ],
      [
        53,
        30,
        "east"
      ],
      [
        19,
        40,
        "west"
      ],
      [
        53,
        39,
        "east"
      ],
      [
        24,
        44,
        "south"
      ],
      [
        46,
        44,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 9,
        "z": 6,
        "room": "west-gallery",
        "asset": "pack4:059"
      },
      {
        "x": 43,
        "z": 7,
        "room": "east-gallery",
        "asset": "pack5:084"
      },
      {
        "x": 18,
        "z": 17,
        "room": "west-study",
        "asset": "pack4:057"
      },
      {
        "x": 37,
        "z": 18,
        "room": "east-study",
        "asset": "pack5:084"
      },
      {
        "x": 21,
        "z": 31,
        "room": "west-craft",
        "asset": "pack4:064"
      },
      {
        "x": 37,
        "z": 26,
        "room": "east-craft",
        "asset": "pack4:057"
      },
      {
        "x": 24,
        "z": 37,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 46,
        "z": 39,
        "room": "archive",
        "asset": "pack5:084"
      }
    ],
    "courtyard": [
      31,
      26,
      33,
      28
    ],
    "roofWings": [
      {
        "name": "west-gallery",
        "rect": [
          0,
          0,
          28,
          13
        ],
        "style": "long-gable",
        "raise": 2
      },
      {
        "name": "east-gallery",
        "rect": [
          29,
          0,
          54,
          13
        ],
        "style": "double-hill",
        "raise": 1
      },
      {
        "name": "west-study",
        "rect": [
          14,
          14,
          28,
          22
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "east-study",
        "rect": [
          29,
          14,
          42,
          22
        ],
        "style": "edge-rise",
        "raise": 1
      },
      {
        "name": "west-craft",
        "rect": [
          14,
          23,
          28,
          32
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "east-craft",
        "rect": [
          29,
          23,
          54,
          32
        ],
        "style": "long-gable",
        "raise": 0
      },
      {
        "name": "sleep-wing",
        "rect": [
          0,
          33,
          36,
          45
        ],
        "style": "edge-rise",
        "raise": 1
      },
      {
        "name": "archive",
        "rect": [
          37,
          33,
          54,
          45
        ],
        "style": "step-front",
        "raise": 0
      }
    ],
    "posts": [
      9,
      43
    ],
    "detail": "Twin north galleries, a narrow middle waist, and an asymmetric rear with roof-open craft lightwell."
  }
]);
export function getBuilder5Session11NewHouses(){return SPECS.map(compileM2ArchitecturalSpec);}
