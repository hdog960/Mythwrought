import {repairRoof} from './session09-roof-repairs.mjs';
// S46 isolated original coordinate plans.
const SPECS=[
  {
    "category": "potion-shop",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 4,
    "title": "Glimmerdew Three-Leaf Apothecary",
    "extents": {
      "x": 102,
      "y": 10,
      "z": 90
    },
    "parts": [
      [
        10,
        8,
        34,
        30
      ],
      [
        35,
        20,
        56,
        30
      ],
      [
        57,
        10,
        81,
        37
      ],
      [
        19,
        31,
        34,
        51
      ],
      [
        35,
        42,
        67,
        51
      ],
      [
        68,
        38,
        81,
        65
      ],
      [
        35,
        52,
        53,
        76
      ],
      [
        54,
        65,
        67,
        76
      ],
      [
        68,
        66,
        81,
        76
      ]
    ],
    "partitions": [
      [
        "x",
        34,
        20,
        30,
        [
          24,
          25
        ]
      ],
      [
        "x",
        56,
        20,
        30,
        [
          24,
          25
        ]
      ],
      [
        "z",
        30,
        19,
        34,
        [
          25,
          26
        ]
      ],
      [
        "x",
        34,
        42,
        51,
        [
          46,
          47
        ]
      ],
      [
        "x",
        67,
        42,
        51,
        [
          46,
          47
        ]
      ],
      [
        "z",
        37,
        68,
        81,
        [
          74,
          75
        ]
      ],
      [
        "z",
        51,
        35,
        53,
        [
          43,
          44
        ]
      ],
      [
        "x",
        53,
        65,
        76,
        [
          70,
          71
        ]
      ],
      [
        "x",
        67,
        66,
        76,
        [
          70,
          71
        ]
      ]
    ],
    "entry": [
      [
        21,
        8
      ],
      [
        22,
        8
      ]
    ],
    "posts": [
      [
        15,
        13
      ],
      [
        28,
        14
      ],
      [
        16,
        23
      ],
      [
        29,
        25
      ],
      [
        41,
        25
      ],
      [
        50,
        25
      ],
      [
        62,
        15
      ],
      [
        76,
        17
      ],
      [
        64,
        27
      ],
      [
        76,
        32
      ],
      [
        24,
        36
      ],
      [
        29,
        45
      ],
      [
        41,
        47
      ],
      [
        52,
        46
      ],
      [
        62,
        47
      ],
      [
        73,
        43
      ],
      [
        76,
        56
      ],
      [
        41,
        58
      ],
      [
        48,
        68
      ],
      [
        60,
        70
      ],
      [
        74,
        71
      ]
    ],
    "ridge": [
      [
        12,
        10,
        32,
        10
      ],
      [
        12,
        12,
        12,
        28
      ],
      [
        37,
        22,
        54,
        22
      ],
      [
        59,
        12,
        79,
        12
      ],
      [
        79,
        14,
        79,
        35
      ],
      [
        21,
        33,
        21,
        49
      ],
      [
        37,
        44,
        65,
        44
      ],
      [
        70,
        40,
        70,
        63
      ],
      [
        37,
        54,
        37,
        74
      ],
      [
        39,
        74,
        79,
        74
      ]
    ],
    "fixtures": [
      [
        20,
        17,
        "service-counter",
        "pack5:086"
      ],
      [
        45,
        25,
        "vial-display",
        "pack5:087"
      ],
      [
        69,
        20,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        25,
        40,
        "preparation-table",
        "pack4:059"
      ],
      [
        55,
        46,
        "preparation-table",
        "pack4:059"
      ],
      [
        74,
        53,
        "stock-crate",
        "pack4:057"
      ],
      [
        44,
        63,
        "stock-crate",
        "pack4:057"
      ],
      [
        60,
        72,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        18,
        "unlit-lantern"
      ],
      [
        32,
        12,
        "unlit-lantern"
      ],
      [
        79,
        29,
        "unlit-lantern"
      ],
      [
        21,
        43,
        "unlit-lantern"
      ],
      [
        65,
        49,
        "unlit-lantern"
      ],
      [
        79,
        60,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Dewlight sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 11,
          "z0": 9,
          "x1": 33,
          "z1": 29
        },
        "target": [
          23,
          19
        ]
      },
      {
        "name": "Vial bridge",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 35,
          "z0": 21,
          "x1": 55,
          "z1": 29
        },
        "target": [
          46,
          26
        ]
      },
      {
        "name": "East alchemy leaf",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 58,
          "z0": 11,
          "x1": 80,
          "z1": 36
        },
        "target": [
          70,
          26
        ]
      },
      {
        "name": "West preparation stem",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 20,
          "z0": 31,
          "x1": 33,
          "z1": 50
        },
        "target": [
          26,
          44
        ]
      },
      {
        "name": "Central preparation bridge",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 35,
          "z0": 43,
          "x1": 66,
          "z1": 50
        },
        "target": [
          56,
          47
        ]
      },
      {
        "name": "East stock spine",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 69,
          "z0": 38,
          "x1": 80,
          "z1": 64
        },
        "target": [
          75,
          57
        ]
      },
      {
        "name": "Southern reserve leaf",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 36,
          "z0": 52,
          "x1": 52,
          "z1": 75
        },
        "target": [
          45,
          69
        ]
      },
      {
        "name": "Lower stock bridge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 54,
          "z0": 66,
          "x1": 66,
          "z1": 75
        },
        "target": [
          61,
          70
        ]
      },
      {
        "name": "East receiving reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 69,
          "z0": 66,
          "x1": 80,
          "z1": 75
        },
        "target": [
          76,
          73
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north entrance"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "east and west routes"
      ],
      [
        "alchemy-workspace",
        "storage",
        "lower bridge and reserve"
      ]
    ],
    "signature": "Three-leaf enchanted apothecary with two narrow upper links, an open court and lower archive loop.",
    "windows": [
      [
        10,
        10
      ],
      [
        10,
        15
      ],
      [
        10,
        20
      ],
      [
        10,
        25
      ],
      [
        12,
        8
      ],
      [
        15,
        30
      ],
      [
        17,
        8
      ],
      [
        27,
        8
      ],
      [
        32,
        8
      ],
      [
        34,
        11
      ],
      [
        34,
        16
      ],
      [
        35,
        20
      ],
      [
        35,
        30
      ],
      [
        40,
        20
      ],
      [
        40,
        30
      ],
      [
        45,
        20
      ],
      [
        45,
        30
      ],
      [
        50,
        20
      ],
      [
        50,
        30
      ],
      [
        55,
        20
      ],
      [
        55,
        30
      ],
      [
        57,
        13
      ],
      [
        57,
        18
      ],
      [
        57,
        33
      ],
      [
        58,
        37
      ],
      [
        60,
        10
      ],
      [
        63,
        37
      ],
      [
        65,
        10
      ],
      [
        70,
        10
      ],
      [
        75,
        10
      ],
      [
        80,
        10
      ],
      [
        81,
        14
      ],
      [
        81,
        19
      ],
      [
        81,
        24
      ],
      [
        81,
        29
      ],
      [
        81,
        34
      ],
      [
        19,
        31
      ],
      [
        19,
        36
      ],
      [
        19,
        41
      ],
      [
        19,
        46
      ],
      [
        24,
        51
      ],
      [
        29,
        51
      ],
      [
        34,
        31
      ],
      [
        34,
        36
      ],
      [
        34,
        41
      ],
      [
        34,
        51
      ],
      [
        38,
        42
      ],
      [
        43,
        42
      ],
      [
        48,
        42
      ],
      [
        53,
        42
      ],
      [
        54,
        51
      ],
      [
        58,
        42
      ],
      [
        59,
        51
      ],
      [
        63,
        42
      ],
      [
        64,
        51
      ],
      [
        68,
        52
      ],
      [
        68,
        57
      ],
      [
        68,
        62
      ],
      [
        81,
        39
      ],
      [
        81,
        44
      ],
      [
        81,
        49
      ],
      [
        81,
        54
      ],
      [
        81,
        59
      ],
      [
        81,
        64
      ],
      [
        35,
        55
      ],
      [
        35,
        60
      ],
      [
        35,
        65
      ],
      [
        35,
        70
      ],
      [
        35,
        75
      ],
      [
        39,
        76
      ],
      [
        44,
        76
      ],
      [
        49,
        76
      ],
      [
        53,
        52
      ],
      [
        53,
        57
      ],
      [
        53,
        62
      ],
      [
        54,
        76
      ],
      [
        55,
        65
      ],
      [
        59,
        76
      ],
      [
        60,
        65
      ],
      [
        64,
        76
      ],
      [
        65,
        65
      ],
      [
        69,
        76
      ],
      [
        74,
        76
      ],
      [
        79,
        76
      ],
      [
        81,
        69
      ],
      [
        81,
        74
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 4,
    "title": "Honeybough Twin-Grove Bakehouse",
    "extents": {
      "x": 104,
      "y": 10,
      "z": 90
    },
    "parts": [
      [
        9,
        9,
        37,
        29
      ],
      [
        38,
        20,
        63,
        29
      ],
      [
        64,
        9,
        87,
        35
      ],
      [
        9,
        30,
        24,
        62
      ],
      [
        25,
        47,
        45,
        62
      ],
      [
        46,
        52,
        63,
        62
      ],
      [
        64,
        36,
        87,
        62
      ],
      [
        30,
        63,
        53,
        79
      ],
      [
        54,
        68,
        75,
        79
      ],
      [
        76,
        63,
        87,
        79
      ]
    ],
    "partitions": [
      [
        "x",
        37,
        20,
        29,
        [
          24,
          25
        ]
      ],
      [
        "x",
        63,
        20,
        29,
        [
          24,
          25
        ]
      ],
      [
        "z",
        29,
        9,
        24,
        [
          16,
          17
        ]
      ],
      [
        "x",
        24,
        47,
        62,
        [
          54,
          55
        ]
      ],
      [
        "x",
        45,
        52,
        62,
        [
          56,
          57
        ]
      ],
      [
        "x",
        63,
        52,
        62,
        [
          56,
          57
        ]
      ],
      [
        "z",
        35,
        64,
        87,
        [
          75,
          76
        ]
      ],
      [
        "z",
        62,
        30,
        45,
        [
          36,
          37
        ]
      ],
      [
        "x",
        53,
        68,
        79,
        [
          73,
          74
        ]
      ],
      [
        "x",
        75,
        68,
        79,
        [
          73,
          74
        ]
      ],
      [
        "z",
        62,
        76,
        87,
        [
          81,
          82
        ]
      ]
    ],
    "entry": [
      [
        21,
        9
      ],
      [
        22,
        9
      ]
    ],
    "posts": [
      [
        14,
        14
      ],
      [
        30,
        14
      ],
      [
        15,
        23
      ],
      [
        31,
        24
      ],
      [
        44,
        24
      ],
      [
        57,
        24
      ],
      [
        69,
        14
      ],
      [
        81,
        15
      ],
      [
        70,
        26
      ],
      [
        81,
        30
      ],
      [
        14,
        36
      ],
      [
        19,
        47
      ],
      [
        15,
        57
      ],
      [
        30,
        52
      ],
      [
        39,
        57
      ],
      [
        51,
        57
      ],
      [
        59,
        57
      ],
      [
        70,
        42
      ],
      [
        81,
        45
      ],
      [
        70,
        55
      ],
      [
        81,
        57
      ],
      [
        35,
        69
      ],
      [
        46,
        73
      ],
      [
        59,
        73
      ],
      [
        69,
        74
      ],
      [
        81,
        70
      ]
    ],
    "ridge": [
      [
        11,
        11,
        35,
        11
      ],
      [
        11,
        13,
        11,
        27
      ],
      [
        40,
        22,
        61,
        22
      ],
      [
        66,
        11,
        85,
        11
      ],
      [
        85,
        13,
        85,
        33
      ],
      [
        11,
        32,
        11,
        60
      ],
      [
        27,
        49,
        43,
        49
      ],
      [
        48,
        54,
        61,
        54
      ],
      [
        66,
        38,
        66,
        60
      ],
      [
        85,
        38,
        85,
        60
      ],
      [
        32,
        65,
        32,
        77
      ],
      [
        34,
        77,
        85,
        77
      ]
    ],
    "fixtures": [
      [
        20,
        18,
        "service-counter",
        "pack5:086"
      ],
      [
        48,
        24,
        "bread-display",
        "pack5:087"
      ],
      [
        73,
        19,
        "oven",
        "pack5:090"
      ],
      [
        16,
        42,
        "preparation-table",
        "pack4:059"
      ],
      [
        34,
        55,
        "preparation-table",
        "pack4:059"
      ],
      [
        54,
        57,
        "stock-crate",
        "pack4:057"
      ],
      [
        76,
        48,
        "preparation-table",
        "pack4:059"
      ],
      [
        42,
        70,
        "stock-crate",
        "pack4:057"
      ],
      [
        64,
        73,
        "stock-crate",
        "pack4:057"
      ],
      [
        82,
        72,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        11,
        20,
        "unlit-lantern"
      ],
      [
        35,
        13,
        "unlit-lantern"
      ],
      [
        85,
        28,
        "unlit-lantern"
      ],
      [
        11,
        48,
        "unlit-lantern"
      ],
      [
        43,
        59,
        "unlit-lantern"
      ],
      [
        85,
        58,
        "unlit-lantern"
      ],
      [
        85,
        75,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Honey bread salon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 10,
          "z0": 10,
          "x1": 36,
          "z1": 28
        },
        "target": [
          25,
          20
        ]
      },
      {
        "name": "Display bridge",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 38,
          "z0": 21,
          "x1": 62,
          "z1": 28
        },
        "target": [
          52,
          25
        ]
      },
      {
        "name": "Grove oven chamber",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 65,
          "z0": 10,
          "x1": 86,
          "z1": 34
        },
        "target": [
          77,
          25
        ]
      },
      {
        "name": "West dough spine",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 10,
          "z0": 30,
          "x1": 23,
          "z1": 61
        },
        "target": [
          17,
          51
        ]
      },
      {
        "name": "Kneading court",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 25,
          "z0": 48,
          "x1": 44,
          "z1": 61
        },
        "target": [
          35,
          57
        ]
      },
      {
        "name": "Flour bridge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 46,
          "z0": 53,
          "x1": 62,
          "z1": 61
        },
        "target": [
          56,
          58
        ]
      },
      {
        "name": "East preparation hall",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 65,
          "z0": 36,
          "x1": 86,
          "z1": 61
        },
        "target": [
          78,
          54
        ]
      },
      {
        "name": "Southern flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 63,
          "x1": 52,
          "z1": 78
        },
        "target": [
          43,
          74
        ]
      },
      {
        "name": "Lower stock arcade",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 54,
          "z0": 69,
          "x1": 74,
          "z1": 78
        },
        "target": [
          66,
          74
        ]
      },
      {
        "name": "East delivery bay",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 77,
          "z0": 63,
          "x1": 86,
          "z1": 78
        },
        "target": [
          82,
          75
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north entrance"
      ],
      [
        "sales-floor",
        "oven",
        "east bridge"
      ],
      [
        "sales-floor",
        "food-preparation",
        "west stem"
      ],
      [
        "oven",
        "food-preparation",
        "east stem"
      ],
      [
        "food-preparation",
        "storage",
        "lower return"
      ]
    ],
    "signature": "Twin-grove bakery with wide east oven and preparation wing, narrow western dough spine, staggered flour bridge and deep lower delivery loop.",
    "windows": [
      [
        9,
        11
      ],
      [
        9,
        16
      ],
      [
        9,
        21
      ],
      [
        9,
        26
      ],
      [
        11,
        9
      ],
      [
        16,
        9
      ],
      [
        26,
        9
      ],
      [
        26,
        29
      ],
      [
        31,
        9
      ],
      [
        31,
        29
      ],
      [
        36,
        9
      ],
      [
        36,
        29
      ],
      [
        37,
        13
      ],
      [
        37,
        18
      ],
      [
        40,
        20
      ],
      [
        41,
        29
      ],
      [
        45,
        20
      ],
      [
        46,
        29
      ],
      [
        50,
        20
      ],
      [
        51,
        29
      ],
      [
        55,
        20
      ],
      [
        56,
        29
      ],
      [
        60,
        20
      ],
      [
        61,
        29
      ],
      [
        64,
        11
      ],
      [
        64,
        16
      ],
      [
        64,
        31
      ],
      [
        66,
        9
      ],
      [
        71,
        9
      ],
      [
        76,
        9
      ],
      [
        81,
        9
      ],
      [
        86,
        9
      ],
      [
        87,
        13
      ],
      [
        87,
        18
      ],
      [
        87,
        23
      ],
      [
        87,
        28
      ],
      [
        87,
        33
      ],
      [
        9,
        31
      ],
      [
        9,
        36
      ],
      [
        9,
        41
      ],
      [
        9,
        46
      ],
      [
        9,
        51
      ],
      [
        9,
        56
      ],
      [
        9,
        61
      ],
      [
        13,
        62
      ],
      [
        18,
        62
      ],
      [
        23,
        62
      ],
      [
        24,
        31
      ],
      [
        24,
        36
      ],
      [
        24,
        41
      ],
      [
        24,
        46
      ],
      [
        28,
        47
      ],
      [
        28,
        62
      ],
      [
        33,
        47
      ],
      [
        38,
        47
      ],
      [
        43,
        47
      ],
      [
        45,
        50
      ],
      [
        48,
        52
      ],
      [
        53,
        52
      ],
      [
        58,
        52
      ],
      [
        58,
        62
      ],
      [
        63,
        52
      ],
      [
        63,
        62
      ],
      [
        64,
        36
      ],
      [
        64,
        41
      ],
      [
        64,
        46
      ],
      [
        64,
        51
      ],
      [
        68,
        62
      ],
      [
        73,
        62
      ],
      [
        87,
        38
      ],
      [
        87,
        43
      ],
      [
        87,
        48
      ],
      [
        87,
        53
      ],
      [
        87,
        58
      ],
      [
        30,
        65
      ],
      [
        30,
        70
      ],
      [
        30,
        75
      ],
      [
        31,
        79
      ],
      [
        36,
        79
      ],
      [
        41,
        79
      ],
      [
        46,
        79
      ],
      [
        51,
        79
      ],
      [
        53,
        67
      ],
      [
        56,
        79
      ],
      [
        57,
        68
      ],
      [
        61,
        79
      ],
      [
        62,
        68
      ],
      [
        66,
        79
      ],
      [
        67,
        68
      ],
      [
        71,
        79
      ],
      [
        72,
        68
      ],
      [
        76,
        64
      ],
      [
        76,
        79
      ],
      [
        81,
        79
      ],
      [
        86,
        79
      ],
      [
        87,
        63
      ],
      [
        87,
        68
      ],
      [
        87,
        73
      ],
      [
        87,
        78
      ]
    ]
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:015',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=s.biome==='snow'?'pack3:025':s.biome==='enchanted-forest'?'pack3:026':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',roof);}
 function door(x,z,type){if(!inside(x,z)||![2,3,4].every(y=>cells.get(key(x,y,z))?.kind==='wall'))throw Error('door not backed by wall '+xz(x,z));for(let y=2;y<=4;y++)cells.delete(key(x,y,z));openings.push({type,x,y:2,z,clearHeightCells:3,...(type==='entrance'?{doorSymbol:M.door,doorOpenState:'unverified'}:{})});}
 for(const [axis,n,a,b,gates] of s.partitions){for(let v=a;v<=b;v++){const x=axis==='x'?n:v,z=axis==='x'?v:n;if(!inside(x,z))continue;for(let y=2;y<=5;y++)if(!cells.has(key(x,y,z)))put(x,y,z,'wall',M.wall,'interior partition');}for(const v of gates)door(axis==='x'?n:v,axis==='x'?v:n,'internal-doorway');}
 for(const [x,z] of s.entry)door(x,z,'entrance');
 for(const [x,z] of s.windows){const k=key(x,3,z);if(cells.get(k)?.role!=='exterior')throw Error('window lacks exterior frame '+k);cells.set(k,{x,y:3,z,kind:'window',material:M.window});openings.push({type:'window',x,y:3,z,material:M.window});}
 for(const [x,z] of s.posts){if(!inside(x,z))throw Error('unsupported pier');for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'roof bearing pier');}
 for(const [a,b,c,d] of s.ridge)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){if(!inside(x,z))throw Error('ridge outside roof');put(x,7,z,'roof',roof,'supported roof ridge');}
 for(const [x,z,role,material] of s.fixtures)put(x,2,z,'fixture',material,role);
 for(const [x,z,role] of s.decor)put(x,2,z,'decor',M.decor,role);
 const voxels=[...cells.values()].sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x);
 const refs=[...new Set([...voxels.map(v=>v.material),M.door])].sort();
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'covered asymmetric footprint with supported source ridges',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}
export function getBuilderASession46(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
