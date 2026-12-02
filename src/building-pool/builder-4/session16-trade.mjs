// Builder 4 Session16: independently authored plan coordinates; scoped reservation 7334874766.
// Source-only candidates. No shared integration or physical span approval.
import {buildCommerce} from './session15-trade.mjs';
export const S16_TRADE_SPECS=[
  {
    "category": "butcher",
    "biome": "mountain",
    "size": "small",
    "variation": 2,
    "title": "Cragwillow Switchback Provision Hall",
    "extents": {
      "x": 36,
      "y": 10,
      "z": 34
    },
    "parts": [
      [
        3,
        3,
        17,
        19
      ],
      [
        18,
        9,
        30,
        24
      ],
      [
        8,
        20,
        17,
        29
      ]
    ],
    "entry": [
      [
        3,
        8
      ],
      [
        3,
        9
      ]
    ],
    "partitions": [
      [
        "x",
        17,
        9,
        19,
        [
          14,
          15
        ]
      ],
      [
        "z",
        19,
        8,
        17,
        [
          12,
          13
        ]
      ]
    ],
    "posts": [
      [
        9,
        13
      ],
      [
        24,
        18
      ],
      [
        14,
        25
      ]
    ],
    "fixtures": [
      [
        6,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        12,
        6,
        "provision-display",
        "pack5:087"
      ],
      [
        22,
        12,
        "cutting-table",
        "pack4:059"
      ],
      [
        27,
        20,
        "preparation-table",
        "pack4:059"
      ],
      [
        11,
        23,
        "cold-stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        5,
        16
      ],
      [
        28,
        11
      ],
      [
        15,
        27
      ]
    ],
    "rooms": [
      [
        "Western provision hall",
        [
          "sales-floor",
          "service-counter"
        ],
        [
          4,
          4,
          16,
          18
        ],
        [
          8,
          10
        ]
      ],
      [
        "Eastern cutting wing",
        [
          "butcher-workspace"
        ],
        [
          19,
          10,
          29,
          23
        ],
        [
          23,
          15
        ]
      ],
      [
        "Southern stock spur",
        [
          "cold-storage"
        ],
        [
          9,
          21,
          16,
          28
        ],
        [
          13,
          24
        ]
      ]
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west pair"
      ],
      [
        "sales-floor",
        "butcher-workspace",
        "east pair"
      ],
      [
        "sales-floor",
        "cold-storage",
        "south pair"
      ]
    ],
    "signature": "Long western provision hall with offset eastern work wing and narrow southern cool-stock spur; independent paired access."
  },
  {
    "category": "jeweler",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 3,
    "title": "Moonfacet Four-Court Jewel House",
    "extents": {
      "x": 38,
      "y": 10,
      "z": 35
    },
    "parts": [
      [
        4,
        5,
        18,
        17
      ],
      [
        19,
        8,
        33,
        20
      ],
      [
        13,
        21,
        26,
        30
      ],
      [
        22,
        2,
        29,
        7
      ],
      [
        19,
        18,
        26,
        20
      ]
    ],
    "entry": [
      [
        4,
        10
      ],
      [
        4,
        11
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        8,
        17,
        [
          12,
          13
        ]
      ],
      [
        "z",
        20,
        19,
        26,
        [
          22,
          23
        ]
      ],
      [
        "z",
        8,
        22,
        29,
        [
          25,
          26
        ]
      ]
    ],
    "posts": [
      [
        11,
        8
      ],
      [
        26,
        15
      ],
      [
        19,
        25
      ],
      [
        24,
        5
      ]
    ],
    "fixtures": [
      [
        7,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        13,
        13,
        "jewel-display",
        "pack5:087"
      ],
      [
        22,
        12,
        "appraisal-table",
        "pack4:059"
      ],
      [
        29,
        17,
        "display-case",
        "pack5:087"
      ],
      [
        18,
        26,
        "secure-workbench",
        "pack4:059"
      ],
      [
        25,
        4,
        "inventory-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        6,
        15
      ],
      [
        31,
        10
      ],
      [
        24,
        27
      ],
      [
        27,
        5
      ]
    ],
    "rooms": [
      [
        "West arrival salon",
        [
          "sales-floor",
          "service-counter"
        ],
        [
          5,
          6,
          17,
          16
        ],
        [
          9,
          12
        ]
      ],
      [
        "East jewel gallery",
        [
          "jewelry-display"
        ],
        [
          20,
          9,
          32,
          19
        ],
        [
          24,
          13
        ]
      ],
      [
        "South secure atelier",
        [
          "secure-workroom"
        ],
        [
          14,
          22,
          25,
          29
        ],
        [
          20,
          24
        ]
      ],
      [
        "North inventory court",
        [
          "inventory"
        ],
        [
          23,
          3,
          28,
          6
        ],
        [
          26,
          5
        ]
      ]
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west pair"
      ],
      [
        "sales-floor",
        "jewelry-display",
        "east pair"
      ],
      [
        "jewelry-display",
        "secure-workroom",
        "south pair"
      ],
      [
        "jewelry-display",
        "inventory",
        "north pair"
      ]
    ],
    "signature": "Four asymmetrical display and security courts, west arrival, a compact northern stock branch and broad southern secure atelier."
  }
];
export function getBuilder4Session16Trade(){return S16_TRADE_SPECS.map(buildCommerce);}
