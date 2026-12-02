// Builder 5 S12 independent coordinate-authored originals; provisional source-only reservation 7332862318.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
export const SPECS=Object.freeze([
  {
    "category": "house",
    "biome": "desert",
    "size": "medium",
    "index": 17,
    "title": "Dunefinch Offset Windcourt House",
    "w": 54,
    "d": 48,
    "plan": "Northeastern paired arrival galleries, three central chambers sheltered from a deep east wind notch, broad rear paired rooms",
    "roof": "hip",
    "skin": "pack1:002",
    "roofAsset": "pack3:023",
    "exteriorNotches": [
      [
        0,
        0,
        17,
        13
      ],
      [
        42,
        18,
        53,
        34
      ],
      [
        0,
        35,
        9,
        47
      ]
    ],
    "segments": [
      [
        34,
        2,
        34,
        15
      ],
      [
        2,
        16,
        52,
        16
      ],
      [
        15,
        17,
        15,
        34
      ],
      [
        30,
        17,
        30,
        34
      ],
      [
        10,
        35,
        52,
        35
      ],
      [
        29,
        36,
        29,
        45
      ]
    ],
    "entry": [
      26,
      1,
      "arrival"
    ],
    "doors": [
      {
        "at": [
          34,
          1,
          8
        ],
        "from": "arrival",
        "to": "sun-gallery"
      },
      {
        "at": [
          26,
          1,
          16
        ],
        "from": "arrival",
        "to": "wind-hall"
      },
      {
        "at": [
          39,
          1,
          16
        ],
        "from": "sun-gallery",
        "to": "east-room"
      },
      {
        "at": [
          15,
          1,
          24
        ],
        "from": "west-room",
        "to": "wind-hall"
      },
      {
        "at": [
          30,
          1,
          24
        ],
        "from": "wind-hall",
        "to": "east-room"
      },
      {
        "at": [
          22,
          1,
          35
        ],
        "from": "wind-hall",
        "to": "bedroom"
      },
      {
        "at": [
          36,
          1,
          35
        ],
        "from": "east-room",
        "to": "archive"
      },
      {
        "at": [
          29,
          1,
          40
        ],
        "from": "bedroom",
        "to": "archive"
      }
    ],
    "rooms": [
      {
        "id": "arrival",
        "min": [
          19,
          1,
          2
        ],
        "max": [
          34,
          4,
          16
        ]
      },
      {
        "id": "sun-gallery",
        "min": [
          35,
          1,
          2
        ],
        "max": [
          52,
          4,
          16
        ]
      },
      {
        "id": "west-room",
        "min": [
          2,
          1,
          17
        ],
        "max": [
          15,
          4,
          35
        ]
      },
      {
        "id": "wind-hall",
        "min": [
          16,
          1,
          17
        ],
        "max": [
          30,
          4,
          35
        ]
      },
      {
        "id": "east-room",
        "min": [
          31,
          1,
          19
        ],
        "max": [
          41,
          4,
          35
        ]
      },
      {
        "id": "bedroom",
        "min": [
          11,
          1,
          36
        ],
        "max": [
          29,
          4,
          46
        ]
      },
      {
        "id": "archive",
        "min": [
          30,
          1,
          36
        ],
        "max": [
          52,
          4,
          46
        ]
      }
    ],
    "windows": [
      [
        25,
        1,
        "north"
      ],
      [
        45,
        1,
        "north"
      ],
      [
        18,
        6,
        "west"
      ],
      [
        52,
        8,
        "east"
      ],
      [
        1,
        24,
        "west"
      ],
      [
        41,
        24,
        "east"
      ],
      [
        10,
        40,
        "west"
      ],
      [
        52,
        41,
        "east"
      ],
      [
        20,
        46,
        "south"
      ],
      [
        42,
        46,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 23,
        "z": 7,
        "room": "arrival",
        "asset": "pack4:059"
      },
      {
        "x": 43,
        "z": 8,
        "room": "sun-gallery",
        "asset": "pack5:084"
      },
      {
        "x": 8,
        "z": 23,
        "room": "west-room",
        "asset": "pack4:057"
      },
      {
        "x": 25,
        "z": 34,
        "room": "wind-hall",
        "asset": "pack4:064"
      },
      {
        "x": 35,
        "z": 26,
        "room": "east-room",
        "asset": "pack4:057"
      },
      {
        "x": 18,
        "z": 39,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 40,
        "z": 41,
        "room": "archive",
        "asset": "pack5:084"
      }
    ],
    "courtyard": [
      20,
      23,
      22,
      25
    ],
    "roofWings": [
      {
        "name": "arrival",
        "rect": [
          18,
          0,
          34,
          16
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "sun-gallery",
        "rect": [
          35,
          0,
          53,
          17
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "west-room",
        "rect": [
          0,
          14,
          15,
          35
        ],
        "style": "edge-rise",
        "raise": 0
      },
      {
        "name": "wind-hall",
        "rect": [
          16,
          17,
          30,
          35
        ],
        "style": "step-front",
        "raise": 2
      },
      {
        "name": "east-room",
        "rect": [
          31,
          17,
          41,
          35
        ],
        "style": "double-hill",
        "raise": 0
      },
      {
        "name": "rear-rest",
        "rect": [
          10,
          35,
          29,
          47
        ],
        "style": "long-gable",
        "raise": 0
      },
      {
        "name": "archive",
        "rect": [
          30,
          35,
          53,
          47
        ],
        "style": "edge-rise",
        "raise": 1
      }
    ],
    "posts": [
      25,
      45
    ],
    "detail": "Deep middle east exterior wind notch and offset western rear, roof-open protected central court."
  },
  {
    "category": "house",
    "biome": "mountain",
    "size": "medium",
    "index": 14,
    "title": "Cairnwillow Split-Ridge Lodge",
    "w": 52,
    "d": 46,
    "plan": "Two separated north-facing ridge pavilions with distinct rear exits into a three-room traversing gallery, then narrow paired rear chambers",
    "roof": "steep",
    "skin": "pack1:006",
    "roofAsset": "pack3:025",
    "exteriorNotches": [
      [
        20,
        0,
        32,
        12
      ],
      [
        0,
        27,
        11,
        45
      ],
      [
        43,
        30,
        51,
        45
      ]
    ],
    "segments": [
      [
        2,
        14,
        50,
        14
      ],
      [
        17,
        15,
        17,
        25
      ],
      [
        34,
        15,
        34,
        25
      ],
      [
        2,
        26,
        50,
        26
      ],
      [
        27,
        27,
        27,
        43
      ]
    ],
    "entry": [
      12,
      1,
      "west-pavilion"
    ],
    "doors": [
      {
        "at": [
          12,
          1,
          14
        ],
        "from": "west-pavilion",
        "to": "gear-room"
      },
      {
        "at": [
          40,
          1,
          14
        ],
        "from": "east-pavilion",
        "to": "east-work"
      },
      {
        "at": [
          17,
          1,
          20
        ],
        "from": "gear-room",
        "to": "ridge-gallery"
      },
      {
        "at": [
          34,
          1,
          20
        ],
        "from": "ridge-gallery",
        "to": "east-work"
      },
      {
        "at": [
          20,
          1,
          26
        ],
        "from": "ridge-gallery",
        "to": "bedroom"
      },
      {
        "at": [
          38,
          1,
          26
        ],
        "from": "east-work",
        "to": "map-room"
      },
      {
        "at": [
          27,
          1,
          35
        ],
        "from": "bedroom",
        "to": "map-room"
      }
    ],
    "rooms": [
      {
        "id": "west-pavilion",
        "min": [
          2,
          1,
          2
        ],
        "max": [
          19,
          4,
          13
        ]
      },
      {
        "id": "east-pavilion",
        "min": [
          34,
          1,
          2
        ],
        "max": [
          50,
          4,
          13
        ]
      },
      {
        "id": "gear-room",
        "min": [
          2,
          1,
          15
        ],
        "max": [
          17,
          4,
          26
        ]
      },
      {
        "id": "ridge-gallery",
        "min": [
          18,
          1,
          15
        ],
        "max": [
          34,
          4,
          26
        ]
      },
      {
        "id": "east-work",
        "min": [
          35,
          1,
          15
        ],
        "max": [
          50,
          4,
          26
        ]
      },
      {
        "id": "bedroom",
        "min": [
          13,
          1,
          28
        ],
        "max": [
          27,
          4,
          44
        ]
      },
      {
        "id": "map-room",
        "min": [
          28,
          1,
          31
        ],
        "max": [
          42,
          4,
          44
        ]
      }
    ],
    "windows": [
      [
        7,
        1,
        "north"
      ],
      [
        40,
        1,
        "north"
      ],
      [
        19,
        7,
        "east"
      ],
      [
        33,
        7,
        "west"
      ],
      [
        1,
        20,
        "west"
      ],
      [
        50,
        20,
        "east"
      ],
      [
        12,
        34,
        "west"
      ],
      [
        42,
        34,
        "east"
      ],
      [
        20,
        44,
        "south"
      ],
      [
        36,
        44,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 7,
        "z": 6,
        "room": "west-pavilion",
        "asset": "pack4:059"
      },
      {
        "x": 42,
        "z": 7,
        "room": "east-pavilion",
        "asset": "pack5:084"
      },
      {
        "x": 8,
        "z": 20,
        "room": "gear-room",
        "asset": "pack4:057"
      },
      {
        "x": 24,
        "z": 25,
        "room": "ridge-gallery",
        "asset": "pack4:064"
      },
      {
        "x": 42,
        "z": 22,
        "room": "east-work",
        "asset": "pack4:057"
      },
      {
        "x": 18,
        "z": 33,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 35,
        "z": 37,
        "room": "map-room",
        "asset": "pack5:084"
      }
    ],
    "roofWings": [
      {
        "name": "west-pavilion",
        "rect": [
          0,
          0,
          19,
          14
        ],
        "style": "long-gable",
        "raise": 2
      },
      {
        "name": "east-pavilion",
        "rect": [
          33,
          0,
          51,
          14
        ],
        "style": "double-hill",
        "raise": 1
      },
      {
        "name": "gear-room",
        "rect": [
          0,
          15,
          17,
          26
        ],
        "style": "edge-rise",
        "raise": 0
      },
      {
        "name": "ridge-gallery",
        "rect": [
          18,
          13,
          34,
          26
        ],
        "style": "step-front",
        "raise": 2
      },
      {
        "name": "east-work",
        "rect": [
          35,
          15,
          51,
          29
        ],
        "style": "double-hill",
        "raise": 0
      },
      {
        "name": "bedroom",
        "rect": [
          12,
          27,
          27,
          45
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "map-room",
        "rect": [
          28,
          27,
          42,
          45
        ],
        "style": "edge-rise",
        "raise": 0
      }
    ],
    "posts": [
      7,
      40
    ],
    "detail": "Literal northern slot splitting twin front pavilions and opposed rear recesses."
  }
]);
export function getBuilder5Session12NewHouses(){return SPECS.map(compileM2ArchitecturalSpec);}
