// Builder5 S14 independent coordinate originals; provisional reservation 7333413009.
import {compileM2ArchitecturalSpec} from '../roadmap-1a/m2-originals.mjs';
export const SPECS=Object.freeze([
  {
    "category": "house",
    "biome": "temperate",
    "size": "large",
    "index": 17,
    "title": "Alderfin Three-Branch River Residence",
    "w": 67,
    "d": 58,
    "plan": "Offset northeast arrival wing, western reading branch and eastern craft branch, divided central living hall and staggered rear bed and archive wings",
    "roof": "hip",
    "skin": "pack2:013",
    "roofAsset": "pack3:023",
    "exteriorNotches": [
      [
        0,
        0,
        23,
        16
      ],
      [
        0,
        35,
        15,
        57
      ],
      [
        51,
        42,
        66,
        57
      ]
    ],
    "segments": [
      [
        32,
        2,
        32,
        17
      ],
      [
        2,
        18,
        65,
        18
      ],
      [
        20,
        19,
        20,
        33
      ],
      [
        47,
        19,
        47,
        33
      ],
      [
        16,
        34,
        65,
        34
      ],
      [
        33,
        35,
        33,
        55
      ]
    ],
    "entry": [
      28,
      1,
      "arrival"
    ],
    "doors": [
      {
        "at": [
          32,
          1,
          9
        ],
        "from": "arrival",
        "to": "north-study"
      },
      {
        "at": [
          28,
          1,
          18
        ],
        "from": "arrival",
        "to": "hall"
      },
      {
        "at": [
          38,
          1,
          18
        ],
        "from": "north-study",
        "to": "hall"
      },
      {
        "at": [
          20,
          1,
          25
        ],
        "from": "west-library",
        "to": "hall"
      },
      {
        "at": [
          47,
          1,
          26
        ],
        "from": "hall",
        "to": "east-work"
      },
      {
        "at": [
          25,
          1,
          34
        ],
        "from": "hall",
        "to": "bedroom"
      },
      {
        "at": [
          39,
          1,
          34
        ],
        "from": "hall",
        "to": "archive"
      },
      {
        "at": [
          33,
          1,
          46
        ],
        "from": "bedroom",
        "to": "archive"
      }
    ],
    "rooms": [
      {
        "id": "arrival",
        "min": [
          25,
          1,
          2
        ],
        "max": [
          32,
          4,
          18
        ]
      },
      {
        "id": "north-study",
        "min": [
          33,
          1,
          2
        ],
        "max": [
          65,
          4,
          18
        ]
      },
      {
        "id": "west-library",
        "min": [
          2,
          1,
          19
        ],
        "max": [
          20,
          4,
          34
        ]
      },
      {
        "id": "hall",
        "min": [
          21,
          1,
          19
        ],
        "max": [
          47,
          4,
          34
        ]
      },
      {
        "id": "east-work",
        "min": [
          48,
          1,
          19
        ],
        "max": [
          65,
          4,
          34
        ]
      },
      {
        "id": "bedroom",
        "min": [
          17,
          1,
          36
        ],
        "max": [
          33,
          4,
          56
        ]
      },
      {
        "id": "archive",
        "min": [
          34,
          1,
          43
        ],
        "max": [
          50,
          4,
          56
        ]
      }
    ],
    "windows": [
      [
        27,
        1,
        "north"
      ],
      [
        38,
        1,
        "north"
      ],
      [
        24,
        8,
        "west"
      ],
      [
        65,
        8,
        "east"
      ],
      [
        1,
        25,
        "west"
      ],
      [
        65,
        26,
        "east"
      ],
      [
        16,
        47,
        "west"
      ],
      [
        50,
        48,
        "east"
      ],
      [
        25,
        56,
        "south"
      ],
      [
        42,
        56,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 28,
        "z": 6,
        "room": "arrival",
        "asset": "pack4:059"
      },
      {
        "x": 38,
        "z": 8,
        "room": "north-study",
        "asset": "pack5:084"
      },
      {
        "x": 9,
        "z": 25,
        "room": "west-library",
        "asset": "pack4:057"
      },
      {
        "x": 30,
        "z": 33,
        "room": "hall",
        "asset": "pack4:064"
      },
      {
        "x": 54,
        "z": 25,
        "room": "east-work",
        "asset": "pack4:057"
      },
      {
        "x": 24,
        "z": 46,
        "room": "bedroom",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 43,
        "z": 48,
        "room": "archive",
        "asset": "pack5:084"
      }
    ],
    "courtyard": [
      34,
      25,
      36,
      27
    ],
    "roofWings": [
      {
        "name": "arrival",
        "rect": [
          24,
          0,
          32,
          18
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "study",
        "rect": [
          33,
          0,
          66,
          18
        ],
        "style": "double-hill",
        "raise": 2
      },
      {
        "name": "west-library",
        "rect": [
          0,
          17,
          20,
          34
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "hall",
        "rect": [
          21,
          19,
          47,
          34
        ],
        "style": "edge-rise",
        "raise": 2
      },
      {
        "name": "east-work",
        "rect": [
          48,
          19,
          66,
          41
        ],
        "style": "double-hill",
        "raise": 0
      },
      {
        "name": "bedroom",
        "rect": [
          16,
          35,
          33,
          57
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "archive",
        "rect": [
          34,
          35,
          50,
          57
        ],
        "style": "step-front",
        "raise": 0
      }
    ],
    "posts": [
      26,
      39
    ],
    "detail": "Offset northeast arrival, broad middle branches, opposing rear setbacks and an open-sky hall court."
  },
  {
    "category": "house",
    "biome": "desert",
    "size": "large",
    "index": 16,
    "title": "Sunwren Split-Sirocco Courtyard House",
    "w": 69,
    "d": 57,
    "plan": "Wide northern twin halls; deep opposed middle windbreak recesses, long transverse rear living wing and three separated rear chambers",
    "roof": "hip",
    "skin": "pack1:002",
    "roofAsset": "pack3:024",
    "exteriorNotches": [
      [
        24,
        0,
        43,
        12
      ],
      [
        0,
        22,
        12,
        38
      ],
      [
        55,
        20,
        68,
        32
      ]
    ],
    "segments": [
      [
        2,
        15,
        67,
        15
      ],
      [
        25,
        16,
        25,
        39
      ],
      [
        43,
        16,
        43,
        39
      ],
      [
        13,
        40,
        67,
        40
      ],
      [
        23,
        41,
        23,
        54
      ],
      [
        46,
        41,
        46,
        54
      ]
    ],
    "entry": [
      12,
      1,
      "west-arrival"
    ],
    "doors": [
      {
        "at": [
          12,
          1,
          15
        ],
        "from": "west-arrival",
        "to": "west-work"
      },
      {
        "at": [
          56,
          1,
          15
        ],
        "from": "east-arrival",
        "to": "east-work"
      },
      {
        "at": [
          25,
          1,
          25
        ],
        "from": "west-work",
        "to": "crosshall"
      },
      {
        "at": [
          43,
          1,
          26
        ],
        "from": "crosshall",
        "to": "east-work"
      },
      {
        "at": [
          18,
          1,
          40
        ],
        "from": "west-work",
        "to": "west-rest"
      },
      {
        "at": [
          33,
          1,
          40
        ],
        "from": "crosshall",
        "to": "middle-rest"
      },
      {
        "at": [
          53,
          1,
          40
        ],
        "from": "east-work",
        "to": "archive"
      },
      {
        "at": [
          23,
          1,
          47
        ],
        "from": "west-rest",
        "to": "middle-rest"
      },
      {
        "at": [
          46,
          1,
          47
        ],
        "from": "middle-rest",
        "to": "archive"
      }
    ],
    "rooms": [
      {
        "id": "west-arrival",
        "min": [
          2,
          1,
          2
        ],
        "max": [
          23,
          4,
          15
        ]
      },
      {
        "id": "east-arrival",
        "min": [
          45,
          1,
          2
        ],
        "max": [
          67,
          4,
          15
        ]
      },
      {
        "id": "west-work",
        "min": [
          14,
          1,
          23
        ],
        "max": [
          25,
          4,
          40
        ]
      },
      {
        "id": "crosshall",
        "min": [
          26,
          1,
          16
        ],
        "max": [
          43,
          4,
          40
        ]
      },
      {
        "id": "east-work",
        "min": [
          44,
          1,
          33
        ],
        "max": [
          54,
          4,
          40
        ]
      },
      {
        "id": "west-rest",
        "min": [
          2,
          1,
          41
        ],
        "max": [
          23,
          4,
          55
        ]
      },
      {
        "id": "middle-rest",
        "min": [
          24,
          1,
          41
        ],
        "max": [
          46,
          4,
          55
        ]
      },
      {
        "id": "archive",
        "min": [
          47,
          1,
          41
        ],
        "max": [
          67,
          4,
          55
        ]
      }
    ],
    "windows": [
      [
        8,
        1,
        "north"
      ],
      [
        56,
        1,
        "north"
      ],
      [
        23,
        6,
        "east"
      ],
      [
        44,
        6,
        "west"
      ],
      [
        13,
        29,
        "west"
      ],
      [
        54,
        26,
        "east"
      ],
      [
        1,
        47,
        "west"
      ],
      [
        67,
        47,
        "east"
      ],
      [
        12,
        55,
        "south"
      ],
      [
        34,
        55,
        "south"
      ],
      [
        56,
        55,
        "south"
      ]
    ],
    "fixtures": [
      {
        "x": 9,
        "z": 7,
        "room": "west-arrival",
        "asset": "pack4:059"
      },
      {
        "x": 56,
        "z": 8,
        "room": "east-arrival",
        "asset": "pack5:084"
      },
      {
        "x": 17,
        "z": 28,
        "room": "west-work",
        "asset": "pack4:057"
      },
      {
        "x": 37,
        "z": 39,
        "room": "crosshall",
        "asset": "pack4:064"
      },
      {
        "x": 49,
        "z": 36,
        "room": "east-work",
        "asset": "pack4:057"
      },
      {
        "x": 11,
        "z": 48,
        "room": "west-rest",
        "asset": "pack5:082",
        "variant": "wanderer-quilt"
      },
      {
        "x": 31,
        "z": 48,
        "room": "middle-rest",
        "asset": "pack4:057"
      },
      {
        "x": 56,
        "z": 48,
        "room": "archive",
        "asset": "pack5:084"
      }
    ],
    "courtyard": [
      31,
      24,
      35,
      28
    ],
    "roofWings": [
      {
        "name": "west-arrival",
        "rect": [
          0,
          0,
          23,
          15
        ],
        "style": "long-gable",
        "raise": 2
      },
      {
        "name": "east-arrival",
        "rect": [
          44,
          0,
          68,
          15
        ],
        "style": "double-hill",
        "raise": 1
      },
      {
        "name": "west-work",
        "rect": [
          0,
          16,
          25,
          40
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "crosshall",
        "rect": [
          26,
          13,
          43,
          40
        ],
        "style": "edge-rise",
        "raise": 2
      },
      {
        "name": "east-work",
        "rect": [
          44,
          16,
          68,
          40
        ],
        "style": "double-hill",
        "raise": 0
      },
      {
        "name": "west-rest",
        "rect": [
          0,
          41,
          23,
          56
        ],
        "style": "long-gable",
        "raise": 1
      },
      {
        "name": "middle-rest",
        "rect": [
          24,
          41,
          46,
          56
        ],
        "style": "step-front",
        "raise": 0
      },
      {
        "name": "archive",
        "rect": [
          47,
          41,
          68,
          56
        ],
        "style": "edge-rise",
        "raise": 1
      }
    ],
    "posts": [
      9,
      56
    ],
    "detail": "Deep central northern wind court, opposed lateral recesses and full-width rear residential crossbar."
  }
]);
export function getBuilder5Session14NewHouses(){return SPECS.map(compileM2ArchitecturalSpec);}
