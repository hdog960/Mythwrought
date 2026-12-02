import {repairRoof} from './session09-roof-repairs.mjs';
// S45 isolated original coordinate plans.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 4,
    "title": "Moonwillow Tri-Court Arcane Gallery",
    "extents": {
      "x": 100,
      "y": 10,
      "z": 90
    },
    "parts": [
      [
        10,
        8,
        35,
        28
      ],
      [
        36,
        18,
        61,
        28
      ],
      [
        62,
        8,
        86,
        38
      ],
      [
        10,
        29,
        27,
        57
      ],
      [
        28,
        46,
        61,
        57
      ],
      [
        62,
        39,
        79,
        76
      ],
      [
        33,
        58,
        61,
        76
      ],
      [
        10,
        58,
        23,
        72
      ]
    ],
    "partitions": [
      [
        "x",
        35,
        18,
        28,
        [
          22,
          23
        ]
      ],
      [
        "x",
        61,
        18,
        28,
        [
          22,
          23
        ]
      ],
      [
        "z",
        28,
        10,
        27,
        [
          18,
          19
        ]
      ],
      [
        "x",
        27,
        46,
        57,
        [
          50,
          51
        ]
      ],
      [
        "x",
        61,
        46,
        57,
        [
          50,
          51
        ]
      ],
      [
        "z",
        38,
        62,
        79,
        [
          70,
          71
        ]
      ],
      [
        "z",
        57,
        33,
        61,
        [
          44,
          45
        ]
      ],
      [
        "z",
        57,
        10,
        23,
        [
          16,
          17
        ]
      ]
    ],
    "entry": [
      [
        20,
        8
      ],
      [
        21,
        8
      ]
    ],
    "posts": [
      [
        15,
        13
      ],
      [
        29,
        14
      ],
      [
        16,
        22
      ],
      [
        29,
        24
      ],
      [
        43,
        23
      ],
      [
        55,
        23
      ],
      [
        67,
        14
      ],
      [
        80,
        15
      ],
      [
        69,
        26
      ],
      [
        80,
        32
      ],
      [
        15,
        35
      ],
      [
        22,
        47
      ],
      [
        15,
        53
      ],
      [
        35,
        51
      ],
      [
        49,
        51
      ],
      [
        57,
        53
      ],
      [
        68,
        45
      ],
      [
        74,
        53
      ],
      [
        68,
        65
      ],
      [
        74,
        70
      ],
      [
        39,
        64
      ],
      [
        51,
        67
      ],
      [
        56,
        72
      ],
      [
        16,
        64
      ]
    ],
    "ridge": [
      [
        12,
        10,
        33,
        10
      ],
      [
        12,
        12,
        12,
        26
      ],
      [
        38,
        20,
        59,
        20
      ],
      [
        64,
        10,
        84,
        10
      ],
      [
        84,
        12,
        84,
        36
      ],
      [
        12,
        31,
        12,
        55
      ],
      [
        30,
        48,
        59,
        48
      ],
      [
        64,
        41,
        64,
        74
      ],
      [
        77,
        43,
        77,
        74
      ],
      [
        35,
        60,
        59,
        60
      ],
      [
        35,
        74,
        59,
        74
      ],
      [
        12,
        70,
        21,
        70
      ]
    ],
    "fixtures": [
      [
        19,
        17,
        "service-counter",
        "pack5:086"
      ],
      [
        45,
        24,
        "arcane-display",
        "pack5:087"
      ],
      [
        72,
        19,
        "arcane-display",
        "pack5:087"
      ],
      [
        18,
        41,
        "arcane-display",
        "pack5:087"
      ],
      [
        46,
        53,
        "arcane-display",
        "pack5:087"
      ],
      [
        70,
        60,
        "stock-crate",
        "pack4:057"
      ],
      [
        45,
        68,
        "stock-crate",
        "pack4:057"
      ],
      [
        18,
        68,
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
        33,
        12,
        "unlit-lantern"
      ],
      [
        84,
        29,
        "unlit-lantern"
      ],
      [
        12,
        43,
        "unlit-lantern"
      ],
      [
        59,
        55,
        "unlit-lantern"
      ],
      [
        77,
        64,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Moonlit sales salon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 11,
          "z0": 9,
          "x1": 34,
          "z1": 27
        },
        "target": [
          23,
          19
        ]
      },
      {
        "name": "Northern curio bridge",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 36,
          "z0": 19,
          "x1": 60,
          "z1": 27
        },
        "target": [
          49,
          25
        ]
      },
      {
        "name": "Eastern relic court",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 63,
          "z0": 9,
          "x1": 85,
          "z1": 37
        },
        "target": [
          76,
          25
        ]
      },
      {
        "name": "Western lantern spine",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 11,
          "z0": 30,
          "x1": 26,
          "z1": 56
        },
        "target": [
          20,
          45
        ]
      },
      {
        "name": "Central display arcade",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 28,
          "z0": 47,
          "x1": 60,
          "z1": 56
        },
        "target": [
          42,
          53
        ]
      },
      {
        "name": "Eastern archive",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 63,
          "z0": 39,
          "x1": 78,
          "z1": 75
        },
        "target": [
          72,
          62
        ]
      },
      {
        "name": "South reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 34,
          "z0": 58,
          "x1": 60,
          "z1": 75
        },
        "target": [
          48,
          70
        ]
      },
      {
        "name": "West reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 11,
          "z0": 58,
          "x1": 22,
          "z1": 71
        },
        "target": [
          19,
          66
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
        "arcane-display",
        "north and west galleries"
      ],
      [
        "arcane-display",
        "storage",
        "south archive"
      ]
    ],
    "signature": "Long bent arcane galleries wrap two open courts, with a lower archive return and separate western reserve.",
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
        17,
        8
      ],
      [
        22,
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
        32,
        28
      ],
      [
        35,
        10
      ],
      [
        35,
        15
      ],
      [
        37,
        18
      ],
      [
        37,
        28
      ],
      [
        42,
        18
      ],
      [
        42,
        28
      ],
      [
        47,
        18
      ],
      [
        47,
        28
      ],
      [
        52,
        18
      ],
      [
        52,
        28
      ],
      [
        57,
        18
      ],
      [
        57,
        28
      ],
      [
        62,
        13
      ],
      [
        62,
        33
      ],
      [
        62,
        38
      ],
      [
        67,
        8
      ],
      [
        72,
        8
      ],
      [
        77,
        8
      ],
      [
        82,
        8
      ],
      [
        82,
        38
      ],
      [
        86,
        9
      ],
      [
        86,
        14
      ],
      [
        86,
        19
      ],
      [
        86,
        24
      ],
      [
        86,
        29
      ],
      [
        86,
        34
      ],
      [
        10,
        30
      ],
      [
        10,
        35
      ],
      [
        10,
        40
      ],
      [
        10,
        45
      ],
      [
        10,
        50
      ],
      [
        10,
        55
      ],
      [
        27,
        33
      ],
      [
        27,
        38
      ],
      [
        27,
        43
      ],
      [
        28,
        57
      ],
      [
        29,
        46
      ],
      [
        34,
        46
      ],
      [
        39,
        46
      ],
      [
        44,
        46
      ],
      [
        49,
        46
      ],
      [
        54,
        46
      ],
      [
        59,
        46
      ],
      [
        62,
        43
      ],
      [
        64,
        76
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
        41
      ],
      [
        79,
        46
      ],
      [
        79,
        51
      ],
      [
        79,
        56
      ],
      [
        79,
        61
      ],
      [
        79,
        66
      ],
      [
        79,
        71
      ],
      [
        33,
        62
      ],
      [
        33,
        67
      ],
      [
        33,
        72
      ],
      [
        34,
        76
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
        54,
        76
      ],
      [
        59,
        76
      ],
      [
        10,
        60
      ],
      [
        10,
        65
      ],
      [
        10,
        70
      ],
      [
        13,
        72
      ],
      [
        18,
        72
      ],
      [
        23,
        62
      ],
      [
        23,
        67
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "mountain",
    "size": "large",
    "variation": 3,
    "title": "Cragloaf Switchback Oven Hall",
    "extents": {
      "x": 102,
      "y": 10,
      "z": 88
    },
    "parts": [
      [
        11,
        8,
        40,
        27
      ],
      [
        41,
        18,
        66,
        27
      ],
      [
        67,
        10,
        88,
        42
      ],
      [
        11,
        28,
        27,
        58
      ],
      [
        28,
        43,
        49,
        58
      ],
      [
        50,
        49,
        73,
        58
      ],
      [
        74,
        43,
        88,
        70
      ],
      [
        37,
        59,
        65,
        76
      ]
    ],
    "partitions": [
      [
        "x",
        40,
        18,
        27,
        [
          22,
          23
        ]
      ],
      [
        "x",
        66,
        18,
        27,
        [
          22,
          23
        ]
      ],
      [
        "z",
        27,
        11,
        27,
        [
          18,
          19
        ]
      ],
      [
        "x",
        27,
        43,
        58,
        [
          50,
          51
        ]
      ],
      [
        "x",
        49,
        49,
        58,
        [
          53,
          54
        ]
      ],
      [
        "x",
        73,
        49,
        58,
        [
          53,
          54
        ]
      ],
      [
        "z",
        42,
        74,
        88,
        [
          80,
          81
        ]
      ],
      [
        "z",
        58,
        37,
        49,
        [
          43,
          44
        ]
      ],
      [
        "z",
        58,
        50,
        65,
        [
          57,
          58
        ]
      ]
    ],
    "entry": [
      [
        24,
        8
      ],
      [
        25,
        8
      ]
    ],
    "posts": [
      [
        16,
        13
      ],
      [
        32,
        13
      ],
      [
        16,
        22
      ],
      [
        33,
        23
      ],
      [
        47,
        22
      ],
      [
        59,
        23
      ],
      [
        72,
        15
      ],
      [
        83,
        15
      ],
      [
        73,
        27
      ],
      [
        83,
        35
      ],
      [
        16,
        34
      ],
      [
        22,
        47
      ],
      [
        16,
        53
      ],
      [
        34,
        48
      ],
      [
        44,
        53
      ],
      [
        55,
        54
      ],
      [
        67,
        54
      ],
      [
        79,
        48
      ],
      [
        84,
        57
      ],
      [
        79,
        65
      ],
      [
        43,
        65
      ],
      [
        55,
        66
      ],
      [
        60,
        72
      ]
    ],
    "ridge": [
      [
        13,
        10,
        38,
        10
      ],
      [
        13,
        12,
        13,
        25
      ],
      [
        43,
        20,
        64,
        20
      ],
      [
        69,
        12,
        86,
        12
      ],
      [
        86,
        14,
        86,
        40
      ],
      [
        13,
        30,
        13,
        56
      ],
      [
        30,
        45,
        47,
        45
      ],
      [
        52,
        51,
        71,
        51
      ],
      [
        76,
        45,
        86,
        45
      ],
      [
        86,
        47,
        86,
        68
      ],
      [
        39,
        61,
        63,
        61
      ],
      [
        39,
        74,
        63,
        74
      ]
    ],
    "fixtures": [
      [
        22,
        17,
        "service-counter",
        "pack5:086"
      ],
      [
        50,
        24,
        "bread-display",
        "pack5:087"
      ],
      [
        76,
        24,
        "oven",
        "pack5:090"
      ],
      [
        18,
        40,
        "preparation-table",
        "pack4:059"
      ],
      [
        39,
        51,
        "preparation-table",
        "pack4:059"
      ],
      [
        61,
        54,
        "stock-crate",
        "pack4:057"
      ],
      [
        81,
        61,
        "stock-crate",
        "pack4:057"
      ],
      [
        49,
        70,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        13,
        20,
        "unlit-lantern"
      ],
      [
        38,
        12,
        "unlit-lantern"
      ],
      [
        86,
        30,
        "unlit-lantern"
      ],
      [
        13,
        46,
        "unlit-lantern"
      ],
      [
        47,
        55,
        "unlit-lantern"
      ],
      [
        86,
        63,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Caravan bread gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 12,
          "z0": 9,
          "x1": 39,
          "z1": 26
        },
        "target": [
          26,
          20
        ]
      },
      {
        "name": "Bread display bridge",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 41,
          "z0": 19,
          "x1": 65,
          "z1": 26
        },
        "target": [
          54,
          24
        ]
      },
      {
        "name": "Tall oven chamber",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 68,
          "z0": 11,
          "x1": 87,
          "z1": 41
        },
        "target": [
          79,
          29
        ]
      },
      {
        "name": "Dough preparation spine",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 12,
          "z0": 28,
          "x1": 26,
          "z1": 57
        },
        "target": [
          20,
          46
        ]
      },
      {
        "name": "Lower dough court",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 28,
          "z0": 44,
          "x1": 48,
          "z1": 57
        },
        "target": [
          38,
          53
        ]
      },
      {
        "name": "Flour bridge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 50,
          "z0": 49,
          "x1": 72,
          "z1": 57
        },
        "target": [
          63,
          55
        ]
      },
      {
        "name": "East receiving gallery",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 75,
          "z0": 43,
          "x1": 87,
          "z1": 69
        },
        "target": [
          81,
          66
        ]
      },
      {
        "name": "South flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 38,
          "z0": 59,
          "x1": 64,
          "z1": 75
        },
        "target": [
          51,
          72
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
        "east gallery"
      ],
      [
        "sales-floor",
        "food-preparation",
        "west spine"
      ],
      [
        "food-preparation",
        "storage",
        "lower return"
      ],
      [
        "oven",
        "storage",
        "east receiving gallery"
      ]
    ],
    "signature": "Switchback mountain bakery, tall east oven wing and west dough spine connected by offset lower flour bridge and deep south reserve.",
    "windows": [
      [
        11,
        9
      ],
      [
        11,
        14
      ],
      [
        11,
        19
      ],
      [
        11,
        24
      ],
      [
        12,
        8
      ],
      [
        17,
        8
      ],
      [
        22,
        8
      ],
      [
        27,
        8
      ],
      [
        28,
        27
      ],
      [
        32,
        8
      ],
      [
        33,
        27
      ],
      [
        37,
        8
      ],
      [
        38,
        27
      ],
      [
        40,
        10
      ],
      [
        40,
        15
      ],
      [
        42,
        18
      ],
      [
        43,
        27
      ],
      [
        47,
        18
      ],
      [
        48,
        27
      ],
      [
        52,
        18
      ],
      [
        53,
        27
      ],
      [
        57,
        18
      ],
      [
        58,
        27
      ],
      [
        62,
        18
      ],
      [
        63,
        27
      ],
      [
        67,
        13
      ],
      [
        67,
        28
      ],
      [
        67,
        33
      ],
      [
        67,
        38
      ],
      [
        68,
        42
      ],
      [
        70,
        10
      ],
      [
        73,
        42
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
        85,
        10
      ],
      [
        88,
        12
      ],
      [
        88,
        17
      ],
      [
        88,
        22
      ],
      [
        88,
        27
      ],
      [
        88,
        32
      ],
      [
        88,
        37
      ],
      [
        88,
        42
      ],
      [
        11,
        29
      ],
      [
        11,
        34
      ],
      [
        11,
        39
      ],
      [
        11,
        44
      ],
      [
        11,
        49
      ],
      [
        11,
        54
      ],
      [
        12,
        58
      ],
      [
        17,
        58
      ],
      [
        22,
        58
      ],
      [
        27,
        28
      ],
      [
        27,
        33
      ],
      [
        27,
        38
      ],
      [
        27,
        58
      ],
      [
        32,
        43
      ],
      [
        32,
        58
      ],
      [
        37,
        43
      ],
      [
        42,
        43
      ],
      [
        47,
        43
      ],
      [
        49,
        46
      ],
      [
        51,
        49
      ],
      [
        56,
        49
      ],
      [
        61,
        49
      ],
      [
        66,
        49
      ],
      [
        67,
        58
      ],
      [
        71,
        49
      ],
      [
        72,
        58
      ],
      [
        74,
        46
      ],
      [
        74,
        61
      ],
      [
        74,
        66
      ],
      [
        75,
        70
      ],
      [
        80,
        70
      ],
      [
        85,
        70
      ],
      [
        88,
        47
      ],
      [
        88,
        52
      ],
      [
        88,
        57
      ],
      [
        88,
        62
      ],
      [
        88,
        67
      ],
      [
        37,
        63
      ],
      [
        37,
        68
      ],
      [
        37,
        73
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
        54,
        76
      ],
      [
        59,
        76
      ],
      [
        64,
        76
      ],
      [
        65,
        60
      ],
      [
        65,
        65
      ],
      [
        65,
        70
      ],
      [
        65,
        75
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
export function getBuilderASession45(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
