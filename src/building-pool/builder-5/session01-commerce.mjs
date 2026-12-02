import {buildCommerce} from '../builder-c-bastions/session4-commerce.mjs';
// New authored geometry; original C producer retained unchanged.
export const SPECS=[
  {
    "category": "bakery",
    "biome": "desert",
    "size": "small",
    "variation": 2,
    "title": "Dunemillet Bent-Court Bakehouse",
    "extents": {
      "x": 52,
      "y": 10,
      "z": 44
    },
    "parts": [
      [
        4,
        4,
        22,
        18
      ],
      [
        15,
        19,
        20,
        23
      ],
      [
        10,
        24,
        31,
        37
      ],
      [
        23,
        7,
        36,
        13
      ],
      [
        37,
        4,
        46,
        17
      ]
    ],
    "entry": [
      [
        10,
        4
      ],
      [
        11,
        4
      ]
    ],
    "partitions": [
      [
        "x",
        22,
        7,
        13,
        [
          9,
          10
        ]
      ],
      [
        "x",
        37,
        7,
        13,
        [
          9,
          10
        ]
      ],
      [
        "z",
        18,
        15,
        20,
        [
          17,
          18
        ]
      ],
      [
        "z",
        24,
        15,
        20,
        [
          17,
          18
        ]
      ]
    ],
    "posts": [
      [
        7,
        7
      ],
      [
        19,
        15
      ],
      [
        13,
        27
      ],
      [
        28,
        34
      ],
      [
        40,
        7
      ],
      [
        43,
        14
      ]
    ],
    "fixtures": [
      [
        8,
        11,
        "service-counter",
        "pack5:086"
      ],
      [
        17,
        9,
        "bread-display",
        "pack5:087"
      ],
      [
        14,
        31,
        "food-preparation",
        "pack4:059"
      ],
      [
        25,
        29,
        "oven",
        "pack5:090"
      ],
      [
        25,
        34,
        "preparation-table",
        "pack4:059"
      ],
      [
        40,
        12,
        "flour-crate",
        "pack4:057"
      ],
      [
        43,
        9,
        "bread-stock",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        12,
        14
      ],
      [
        19,
        32
      ],
      [
        42,
        15
      ]
    ],
    "rooms": [
      [
        "North sales hall",
        [
          "sales-floor",
          "service-counter"
        ],
        [
          5,
          5,
          21,
          17
        ],
        [
          12,
          9
        ]
      ],
      [
        "South bake and preparation wing",
        [
          "oven",
          "food-preparation"
        ],
        [
          11,
          25,
          30,
          36
        ],
        [
          21,
          28
        ]
      ],
      [
        "East dry stockroom",
        [
          "storage"
        ],
        [
          38,
          5,
          45,
          16
        ],
        [
          41,
          10
        ]
      ]
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired entrance"
      ],
      [
        "sales-floor",
        "food-preparation",
        "bent south passage"
      ],
      [
        "sales-floor",
        "storage",
        "east covered gallery"
      ]
    ],
    "signature": "Bent low desert sales court with separate southern bake wing and narrow eastern covered dry-stock gallery; architectural intent only."
  },
  {
    "category": "bakery",
    "biome": "snow",
    "size": "small",
    "variation": 1,
    "title": "Rimegrain Cross-Spine Bakery",
    "extents": {
      "x": 53,
      "y": 10,
      "z": 44
    },
    "parts": [
      [
        5,
        6,
        21,
        30
      ],
      [
        22,
        16,
        29,
        22
      ],
      [
        30,
        8,
        47,
        29
      ],
      [
        10,
        31,
        20,
        37
      ]
    ],
    "entry": [
      [
        5,
        11
      ],
      [
        5,
        12
      ]
    ],
    "partitions": [
      [
        "x",
        21,
        16,
        22,
        [
          18,
          19
        ]
      ],
      [
        "x",
        30,
        16,
        22,
        [
          18,
          19
        ]
      ],
      [
        "z",
        30,
        10,
        20,
        [
          14,
          15
        ]
      ]
    ],
    "posts": [
      [
        8,
        9
      ],
      [
        18,
        10
      ],
      [
        8,
        27
      ],
      [
        17,
        26
      ],
      [
        33,
        11
      ],
      [
        44,
        12
      ],
      [
        34,
        26
      ],
      [
        44,
        26
      ]
    ],
    "fixtures": [
      [
        10,
        15,
        "service-counter",
        "pack5:086"
      ],
      [
        17,
        20,
        "bread-display",
        "pack5:087"
      ],
      [
        11,
        24,
        "sales-table",
        "pack4:059"
      ],
      [
        39,
        13,
        "oven",
        "pack5:090"
      ],
      [
        35,
        20,
        "food-preparation",
        "pack4:059"
      ],
      [
        42,
        22,
        "cooling-table",
        "pack4:059"
      ],
      [
        13,
        34,
        "flour-crate",
        "pack4:057"
      ],
      [
        17,
        34,
        "stock-shelf",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        14,
        9
      ],
      [
        39,
        26
      ],
      [
        18,
        32
      ]
    ],
    "rooms": [
      [
        "West insulated sales spine",
        [
          "sales-floor",
          "service-counter"
        ],
        [
          6,
          7,
          20,
          29
        ],
        [
          13,
          18
        ]
      ],
      [
        "East heated bake hall",
        [
          "oven",
          "food-preparation"
        ],
        [
          31,
          9,
          46,
          28
        ],
        [
          38,
          19
        ]
      ],
      [
        "South pantry",
        [
          "storage"
        ],
        [
          11,
          32,
          19,
          36
        ],
        [
          15,
          33
        ]
      ]
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired entrance"
      ],
      [
        "sales-floor",
        "food-preparation",
        "central covered cross-spine"
      ],
      [
        "sales-floor",
        "storage",
        "south paired pantry access"
      ]
    ],
    "signature": "Long west sales spine and offset east baking hall linked by cross-passage, with sheltered south pantry; no simulated heating or live bakery services."
  }
];
export function getBuilder5Session01Commerce(){return SPECS.map(buildCommerce);}
