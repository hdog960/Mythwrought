// Builder 5 S10 independent coordinate-authored originals; provisional source-only reservation 7330463451.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
export const SPECS=Object.freeze([
  {
    "category": "house",
    "biome": "mountain",
    "size": "small",
    "index": 11,
    "title": "Slatefern Stepped Ridge House",
    "w": 41,
    "d": 35,
    "plan": "East-offset arrival and lookout, transverse three-room ridge hall, tapered rear sleeping and map chambers",
    "roof": "steep",
    "skin": "pack1:006",
    "roofAsset": "pack3:025",
    "exteriorNotches": [
      [
        0,
        0,
        15,
        9
      ],
      [
        0,
        24,
        7,
        34
      ],
      [
        30,
        25,
        40,
        34
      ]
    ],
    "segments": [
      [
        25,
        2,
        25,
        11
      ],
      [
        2,
        12,
        39,
        12
      ],
      [
        14,
        13,
        14,
        22
      ],
      [
        28,
        13,
        28,
        22
      ],
      [
        2,
        23,
        39,
        23
      ],
      [
        20,
        24,
        20,
        32
      ]
    ],
    "entry": [
      20,
      1,
      "arrival"
    ],
    "doors": [
      {
        "at": [
          25,
          1,
          6
        ],
        "from": "arrival",
        "to": "lookout"
      },
      {
        "at": [
          20,
          1,
          12
        ],
        "from": "arrival",
        "to": "ridge-hall"
      },
      {
        "at": [
          32,
          1,
          12
        ],
        "from": "lookout",
        "to": "workroom"
      },
      {
        "at": [
          14,
          1,
          17
        ],
        "from": "gear-room",
        "to": "ridge-hall"
      },
      {
        "at": [
          28,
          1,
          17
        ],
        "from": "ridge-hall",
        "to": "workroom"
      },
      {
        "at": [
          19,
          1,
          23
        ],
        "from": "ridge-hall",
        "to": "bedroom"
      },
      {
        "at": [
          25,
          1,
          23
        ],
        "from": "ridge-hall",
        "to": "map-room"
      },
      {
        "at": [
          20,
          1,
          28
        ],
        "from": "bedroom",
        "to": "map-room"
      }
    ],
    "rooms": [
      {
        "id": "arrival",
        "min": [
          17,
          1,
          2
        ],
        "max": [
          25,
          4,
          12
        ]
      },
      {
        "id": "lookout",
        "min": [
          26,
          1,
          2
        ],
        "max": [
          39,
          4,
          12
        ]
      },
      {
        "id": "gear-room",
        "min": [
          2,
          1,
          13
        ],
        "max": [
          14,
          4,
          23
        ]
      },
      {
        "id": "ridge-hall",
        "min": [
          15,
          1,
          13
        ],
        "max": [
          28,
          4,
          23
        ]
      },
      {
        "id": "workroom",
        "min": [
          29,
          1,
          13
        ],
        "max": [
          39,
          4,
          23
        ]
      },
      {
        "id": "bedroom",
        "min": [
          9,
          1,
          25
        ],
        "max": [
          20,
          4,
          33
        ]
      },
      {
        "id": "map-room",
        "min": [
          21,
          1,
          25
        ],
        "max": [
          29,
          4,
          33
        ]
      }
    ],
    "windows": [
      [
        18,
        1,
        "north"
      ],
      [
        33,
        1,
        "north"
      ],
      [
        16,
        5,
        "west"
      ],
      [
        39,
        6,
        "east"
      ],
      [
        1,
        17,
        "west"
      ],
      [
        39,
        17,
        "east"
      ],
      [
        8,
        28,
        "west"
      ],
      [
        29,
        28,
        "east"
      ],
      [
        12,
        33,
        "south"
      ],
      [
        25,
        33,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 18,
        "z": 5,
        "room": "arrival",
        "asset": "pack4:059"
      },
      {
        "x": 33,
        "z": 7,
        "room": "lookout",
        "asset": "pack5:084"
      },
      {
        "x": 6,
        "z": 17,
        "room": "gear-room",
        "asset": "pack4:057"
      },
      {
        "x": 20,
        "z": 22,
        "room": "ridge-hall",
        "asset": "pack4:064"
      },
      {
        "x": 33,
        "z": 18,
        "room": "workroom",
        "asset": "pack4:057"
      },
      {
        "x": 12,
        "z": 27,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 24,
        "z": 29,
        "room": "map-room",
        "asset": "pack5:084"
      }
    ],
    "roofWings": [
      {
        "name": "offset-arrival",
        "rect": [
          16,
          0,
          25,
          12
        ],
        "style": "step-front",
        "raise": 1
      },
      {
        "name": "ridge-lookout",
        "rect": [
          26,
          0,
          40,
          12
        ],
        "style": "long-gable",
        "raise": 2
      },
      {
        "name": "west-gear",
        "rect": [
          0,
          10,
          14,
          23
        ],
        "style": "edge-rise",
        "raise": 0
      },
      {
        "name": "ridge-hall",
        "rect": [
          15,
          13,
          28,
          23
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "east-workroom",
        "rect": [
          29,
          13,
          40,
          23
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "rear-sleep",
        "rect": [
          8,
          24,
          20,
          34
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "map-tail",
        "rect": [
          21,
          24,
          29,
          34
        ],
        "style": "edge-rise",
        "raise": 0
      }
    ],
    "posts": [
      18,
      33
    ],
    "detail": "Three literal exterior recesses, offset ridge entry, transverse hall and narrow rear tail."
  },
  {
    "category": "house",
    "biome": "desert",
    "size": "medium",
    "index": 1,
    "title": "Sandwillow Lantern-Court Residence",
    "w": 51,
    "d": 43,
    "plan": "Asymmetric broad eastward front with separate reception and reading hall, west double service rooms and lantern court, rear paired private rooms",
    "roof": "hip",
    "skin": "pack1:002",
    "roofAsset": "pack3:023",
    "exteriorNotches": [
      [
        0,
        0,
        20,
        13
      ],
      [
        0,
        29,
        17,
        42
      ],
      [
        39,
        28,
        50,
        42
      ]
    ],
    "segments": [
      [
        33,
        2,
        33,
        14
      ],
      [
        2,
        15,
        49,
        15
      ],
      [
        17,
        16,
        17,
        26
      ],
      [
        34,
        16,
        34,
        26
      ],
      [
        2,
        21,
        16,
        21
      ],
      [
        2,
        27,
        49,
        27
      ],
      [
        26,
        28,
        26,
        40
      ]
    ],
    "entry": [
      26,
      1,
      "reception"
    ],
    "doors": [
      {
        "at": [
          33,
          1,
          8
        ],
        "from": "reception",
        "to": "reading"
      },
      {
        "at": [
          24,
          1,
          15
        ],
        "from": "reception",
        "to": "lantern-court"
      },
      {
        "at": [
          43,
          1,
          15
        ],
        "from": "reading",
        "to": "east-room"
      },
      {
        "at": [
          17,
          1,
          18
        ],
        "from": "west-pantry",
        "to": "lantern-court"
      },
      {
        "at": [
          17,
          1,
          24
        ],
        "from": "west-craft",
        "to": "lantern-court"
      },
      {
        "at": [
          8,
          1,
          21
        ],
        "from": "west-pantry",
        "to": "west-craft"
      },
      {
        "at": [
          34,
          1,
          23
        ],
        "from": "lantern-court",
        "to": "east-room"
      },
      {
        "at": [
          21,
          1,
          27
        ],
        "from": "lantern-court",
        "to": "bedroom"
      },
      {
        "at": [
          31,
          1,
          27
        ],
        "from": "lantern-court",
        "to": "archive"
      },
      {
        "at": [
          26,
          1,
          35
        ],
        "from": "bedroom",
        "to": "archive"
      }
    ],
    "rooms": [
      {
        "id": "reception",
        "min": [
          22,
          1,
          2
        ],
        "max": [
          33,
          4,
          15
        ]
      },
      {
        "id": "reading",
        "min": [
          34,
          1,
          2
        ],
        "max": [
          49,
          4,
          15
        ]
      },
      {
        "id": "west-pantry",
        "min": [
          2,
          1,
          16
        ],
        "max": [
          17,
          4,
          21
        ]
      },
      {
        "id": "west-craft",
        "min": [
          2,
          1,
          22
        ],
        "max": [
          17,
          4,
          27
        ]
      },
      {
        "id": "lantern-court",
        "min": [
          18,
          1,
          16
        ],
        "max": [
          34,
          4,
          27
        ]
      },
      {
        "id": "east-room",
        "min": [
          35,
          1,
          16
        ],
        "max": [
          49,
          4,
          27
        ]
      },
      {
        "id": "bedroom",
        "min": [
          19,
          1,
          29
        ],
        "max": [
          26,
          4,
          41
        ]
      },
      {
        "id": "archive",
        "min": [
          27,
          1,
          29
        ],
        "max": [
          38,
          4,
          41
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
        43,
        1,
        "north"
      ],
      [
        21,
        6,
        "west"
      ],
      [
        49,
        7,
        "east"
      ],
      [
        1,
        19,
        "west"
      ],
      [
        49,
        21,
        "east"
      ],
      [
        18,
        35,
        "west"
      ],
      [
        38,
        35,
        "east"
      ],
      [
        20,
        41,
        "south"
      ],
      [
        34,
        41,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 24,
        "z": 6,
        "room": "reception",
        "asset": "pack4:059"
      },
      {
        "x": 42,
        "z": 8,
        "room": "reading",
        "asset": "pack5:084"
      },
      {
        "x": 6,
        "z": 18,
        "room": "west-pantry",
        "asset": "pack4:057"
      },
      {
        "x": 7,
        "z": 24,
        "room": "west-craft",
        "asset": "pack4:057"
      },
      {
        "x": 24,
        "z": 26,
        "room": "lantern-court",
        "asset": "pack4:064"
      },
      {
        "x": 41,
        "z": 22,
        "room": "east-room",
        "asset": "pack5:084"
      },
      {
        "x": 20,
        "z": 33,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 32,
        "z": 35,
        "room": "archive",
        "asset": "pack5:084"
      }
    ],
    "courtyard": [
      27,
      20,
      29,
      22
    ],
    "roofWings": [
      {
        "name": "front-reception",
        "rect": [
          21,
          0,
          33,
          15
        ],
        "style": "long-gable",
        "raise": 2
      },
      {
        "name": "front-reading",
        "rect": [
          34,
          0,
          50,
          15
        ],
        "style": "double-hill",
        "raise": 1
      },
      {
        "name": "west-pantry",
        "rect": [
          0,
          14,
          17,
          21
        ],
        "style": "edge-rise",
        "raise": 0
      },
      {
        "name": "west-craft",
        "rect": [
          0,
          22,
          17,
          28
        ],
        "style": "step-front",
        "raise": 1
      },
      {
        "name": "court-lantern",
        "rect": [
          18,
          16,
          34,
          28
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "east-service",
        "rect": [
          35,
          16,
          50,
          27
        ],
        "style": "edge-rise",
        "raise": 0
      },
      {
        "name": "rear-rest",
        "rect": [
          18,
          28,
          26,
          42
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "rear-archive",
        "rect": [
          27,
          28,
          38,
          42
        ],
        "style": "long-gable",
        "raise": 1
      }
    ],
    "posts": [
      24,
      45
    ],
    "detail": "Eight functional rooms, deep asymmetric edge recesses, and independently roof-open lantern court."
  }
]);
export function getBuilder5Session10NewHouses(){return SPECS.map(compileM2ArchitecturalSpec);}
