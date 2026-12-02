import {repairRoof} from './session09-roof-repairs.mjs';
// New originals with continuous full-height decks and actual crown profiles.
const SPECS=[
  {
    "category": "market-square",
    "biome": "mountain",
    "size": "large",
    "variation": 3,
    "title": "Granitewind Switchcourt Exchange",
    "extents": {
      "x": 95,
      "y": 10,
      "z": 76
    },
    "parts": [
      [
        4,
        5,
        24,
        28
      ],
      [
        25,
        16,
        32,
        21
      ],
      [
        33,
        6,
        55,
        30
      ],
      [
        44,
        31,
        49,
        40
      ],
      [
        29,
        41,
        63,
        55
      ],
      [
        64,
        46,
        70,
        51
      ],
      [
        71,
        34,
        88,
        63
      ],
      [
        8,
        48,
        20,
        69
      ],
      [
        21,
        49,
        28,
        54
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        16,
        21,
        [
          18,
          19
        ]
      ],
      [
        "x",
        33,
        16,
        21,
        [
          18,
          19
        ]
      ],
      [
        "z",
        17,
        34,
        54,
        [
          43,
          44
        ]
      ],
      [
        "z",
        30,
        44,
        49,
        [
          46,
          47
        ]
      ],
      [
        "z",
        41,
        44,
        49,
        [
          46,
          47
        ]
      ],
      [
        "x",
        45,
        42,
        54,
        [
          47,
          48
        ]
      ],
      [
        "x",
        63,
        46,
        51,
        [
          48,
          49
        ]
      ],
      [
        "x",
        71,
        46,
        51,
        [
          48,
          49
        ]
      ],
      [
        "z",
        50,
        72,
        87,
        [
          79,
          80
        ]
      ],
      [
        "x",
        29,
        49,
        54,
        [
          51,
          52
        ]
      ],
      [
        "x",
        20,
        49,
        54,
        [
          51,
          52
        ]
      ]
    ],
    "entry": [
      [
        4,
        16
      ],
      [
        4,
        17
      ]
    ],
    "windows": [
      [
        4,
        9
      ],
      [
        4,
        24
      ],
      [
        9,
        5
      ],
      [
        20,
        5
      ],
      [
        9,
        28
      ],
      [
        20,
        28
      ],
      [
        33,
        10
      ],
      [
        41,
        6
      ],
      [
        50,
        6
      ],
      [
        55,
        12
      ],
      [
        55,
        24
      ],
      [
        37,
        30
      ],
      [
        52,
        30
      ],
      [
        29,
        45
      ],
      [
        34,
        41
      ],
      [
        37,
        55
      ],
      [
        50,
        55
      ],
      [
        59,
        41
      ],
      [
        63,
        43
      ],
      [
        71,
        38
      ],
      [
        78,
        34
      ],
      [
        84,
        34
      ],
      [
        88,
        39
      ],
      [
        88,
        58
      ],
      [
        78,
        63
      ],
      [
        8,
        52
      ],
      [
        8,
        65
      ],
      [
        12,
        69
      ],
      [
        18,
        69
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        20,
        24
      ],
      [
        38,
        11
      ],
      [
        50,
        12
      ],
      [
        39,
        23
      ],
      [
        51,
        26
      ],
      [
        34,
        46
      ],
      [
        41,
        52
      ],
      [
        51,
        45
      ],
      [
        59,
        51
      ],
      [
        76,
        39
      ],
      [
        84,
        45
      ],
      [
        76,
        55
      ],
      [
        84,
        59
      ],
      [
        12,
        54
      ],
      [
        16,
        64
      ]
    ],
    "ridge": [
      [
        8,
        12,
        21,
        12
      ],
      [
        8,
        23,
        20,
        23
      ],
      [
        37,
        12,
        51,
        12
      ],
      [
        38,
        24,
        51,
        24
      ],
      [
        33,
        44,
        42,
        44
      ],
      [
        49,
        52,
        59,
        52
      ],
      [
        75,
        40,
        84,
        40
      ],
      [
        76,
        56,
        84,
        56
      ],
      [
        12,
        52,
        12,
        65
      ]
    ],
    "fixtures": [
      [
        11,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        10,
        "vendor-display",
        "pack5:087"
      ],
      [
        9,
        24,
        "vendor-display",
        "pack5:087"
      ],
      [
        37,
        12,
        "trade-table",
        "pack4:059"
      ],
      [
        48,
        15,
        "vendor-stall",
        "pack5:087"
      ],
      [
        38,
        26,
        "provision-table",
        "pack4:059"
      ],
      [
        52,
        23,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        50,
        "rest-bench",
        "pack4:058"
      ],
      [
        53,
        47,
        "vendor-stall",
        "pack5:087"
      ],
      [
        59,
        54,
        "stock-crate",
        "pack4:057"
      ],
      [
        75,
        43,
        "weighing-table",
        "pack4:059"
      ],
      [
        83,
        56,
        "stock-crate",
        "pack4:057"
      ],
      [
        13,
        58,
        "rest-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        15,
        24,
        "unlit-lantern"
      ],
      [
        45,
        25,
        "unlit-lantern"
      ],
      [
        39,
        49,
        "unlit-lantern"
      ],
      [
        80,
        59,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Western arrival exchange",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 5,
          "x1": 23,
          "z0": 6,
          "z1": 27
        },
        "target": [
          14,
          18
        ]
      },
      {
        "name": "North vendor pavilion",
        "uses": [
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 34,
          "x1": 54,
          "z0": 7,
          "z1": 16
        },
        "target": [
          45,
          12
        ]
      },
      {
        "name": "North packing gallery",
        "uses": [
          "packing"
        ],
        "bounds": {
          "x0": 34,
          "x1": 54,
          "z0": 18,
          "z1": 29
        },
        "target": [
          45,
          23
        ]
      },
      {
        "name": "Central western exchange",
        "uses": [
          "square"
        ],
        "bounds": {
          "x0": 30,
          "x1": 44,
          "z0": 42,
          "z1": 54
        },
        "target": [
          38,
          47
        ]
      },
      {
        "name": "Central eastern trading gallery",
        "uses": [
          "trade"
        ],
        "bounds": {
          "x0": 46,
          "x1": 62,
          "z0": 42,
          "z1": 54
        },
        "target": [
          54,
          49
        ]
      },
      {
        "name": "East weighing market",
        "uses": [
          "weighing"
        ],
        "bounds": {
          "x0": 72,
          "x1": 87,
          "z0": 35,
          "z1": 49
        },
        "target": [
          80,
          42
        ]
      },
      {
        "name": "East supply hall",
        "uses": [
          "supply"
        ],
        "bounds": {
          "x0": 72,
          "x1": 87,
          "z0": 51,
          "z1": 62
        },
        "target": [
          80,
          55
        ]
      },
      {
        "name": "Southwest sheltered seating",
        "uses": [
          "rest"
        ],
        "bounds": {
          "x0": 9,
          "x1": 19,
          "z0": 49,
          "z1": 68
        },
        "target": [
          15,
          60
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "west entry"
      ],
      [
        "public-circulation",
        "vendor-stalls",
        "upper bridge"
      ],
      [
        "vendor-stalls",
        "packing",
        "screen"
      ],
      [
        "packing",
        "square",
        "descending covered neck"
      ],
      [
        "square",
        "trade",
        "central gates"
      ],
      [
        "trade",
        "weighing",
        "east bridge"
      ],
      [
        "weighing",
        "supply",
        "screen"
      ],
      [
        "square",
        "rest",
        "southwest link"
      ]
    ],
    "signature": "Large switchback of five major masses with two lateral stock and seating wings, offset open-air recesses and unequal covered galleries."
  },
  {
    "category": "tailor",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Alderloom Bow-Court Clothiers",
    "extents": {
      "x": 89,
      "y": 10,
      "z": 71
    },
    "parts": [
      [
        4,
        20,
        24,
        44
      ],
      [
        25,
        31,
        34,
        36
      ],
      [
        35,
        5,
        52,
        45
      ],
      [
        53,
        13,
        62,
        18
      ],
      [
        63,
        4,
        81,
        29
      ],
      [
        53,
        37,
        62,
        42
      ],
      [
        63,
        35,
        83,
        62
      ],
      [
        39,
        46,
        45,
        55
      ],
      [
        30,
        56,
        52,
        66
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        31,
        36,
        [
          33,
          34
        ]
      ],
      [
        "x",
        35,
        31,
        36,
        [
          33,
          34
        ]
      ],
      [
        "z",
        21,
        36,
        51,
        [
          43,
          44
        ]
      ],
      [
        "x",
        52,
        13,
        18,
        [
          15,
          16
        ]
      ],
      [
        "x",
        63,
        13,
        18,
        [
          15,
          16
        ]
      ],
      [
        "x",
        52,
        37,
        42,
        [
          39,
          40
        ]
      ],
      [
        "x",
        63,
        37,
        42,
        [
          39,
          40
        ]
      ],
      [
        "z",
        48,
        64,
        82,
        [
          72,
          73
        ]
      ],
      [
        "z",
        45,
        39,
        45,
        [
          41,
          42
        ]
      ],
      [
        "z",
        56,
        39,
        45,
        [
          41,
          42
        ]
      ],
      [
        "z",
        16,
        64,
        80,
        [
          71,
          72
        ]
      ]
    ],
    "entry": [
      [
        4,
        31
      ],
      [
        4,
        32
      ]
    ],
    "windows": [
      [
        4,
        24
      ],
      [
        4,
        40
      ],
      [
        9,
        20
      ],
      [
        20,
        20
      ],
      [
        10,
        44
      ],
      [
        20,
        44
      ],
      [
        35,
        10
      ],
      [
        41,
        5
      ],
      [
        48,
        5
      ],
      [
        52,
        8
      ],
      [
        35,
        25
      ],
      [
        35,
        42
      ],
      [
        52,
        28
      ],
      [
        47,
        45
      ],
      [
        63,
        7
      ],
      [
        69,
        4
      ],
      [
        78,
        4
      ],
      [
        81,
        12
      ],
      [
        81,
        25
      ],
      [
        74,
        29
      ],
      [
        63,
        54
      ],
      [
        70,
        35
      ],
      [
        79,
        35
      ],
      [
        83,
        39
      ],
      [
        83,
        56
      ],
      [
        70,
        62
      ],
      [
        80,
        62
      ],
      [
        30,
        59
      ],
      [
        36,
        66
      ],
      [
        47,
        66
      ],
      [
        52,
        60
      ]
    ],
    "posts": [
      [
        9,
        25
      ],
      [
        20,
        39
      ],
      [
        39,
        10
      ],
      [
        48,
        12
      ],
      [
        40,
        27
      ],
      [
        49,
        32
      ],
      [
        39,
        40
      ],
      [
        68,
        9
      ],
      [
        77,
        13
      ],
      [
        68,
        23
      ],
      [
        77,
        25
      ],
      [
        68,
        40
      ],
      [
        79,
        44
      ],
      [
        68,
        54
      ],
      [
        78,
        58
      ],
      [
        35,
        59
      ],
      [
        48,
        62
      ]
    ],
    "ridge": [
      [
        8,
        26,
        20,
        26
      ],
      [
        9,
        39,
        20,
        39
      ],
      [
        39,
        10,
        39,
        18
      ],
      [
        46,
        25,
        46,
        41
      ],
      [
        67,
        10,
        77,
        10
      ],
      [
        67,
        23,
        77,
        23
      ],
      [
        67,
        41,
        79,
        41
      ],
      [
        67,
        57,
        79,
        57
      ],
      [
        34,
        60,
        48,
        60
      ]
    ],
    "fixtures": [
      [
        9,
        32,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        23,
        "garment-display",
        "pack5:087"
      ],
      [
        15,
        40,
        "fitting-bench",
        "pack4:058"
      ],
      [
        38,
        14,
        "fabric-display",
        "pack5:087"
      ],
      [
        47,
        18,
        "cutting-table",
        "pack4:059"
      ],
      [
        39,
        29,
        "fitting-bench",
        "pack4:058"
      ],
      [
        48,
        40,
        "loom-table",
        "pack4:059"
      ],
      [
        68,
        12,
        "fabric-stock",
        "pack4:057"
      ],
      [
        76,
        9,
        "fabric-display",
        "pack5:087"
      ],
      [
        68,
        25,
        "dye-table",
        "pack4:059"
      ],
      [
        77,
        21,
        "preparation-table",
        "pack4:059"
      ],
      [
        67,
        44,
        "finishing-table",
        "pack4:059"
      ],
      [
        78,
        46,
        "sewing-table",
        "pack4:059"
      ],
      [
        68,
        58,
        "stock-crate",
        "pack4:057"
      ],
      [
        77,
        55,
        "garment-display",
        "pack5:087"
      ],
      [
        35,
        62,
        "dispatch-table",
        "pack4:059"
      ],
      [
        48,
        58,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        27,
        "unlit-lantern"
      ],
      [
        45,
        29,
        "unlit-lantern"
      ],
      [
        74,
        25,
        "unlit-lantern"
      ],
      [
        73,
        54,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West garment salon",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 5,
          "x1": 23,
          "z0": 21,
          "z1": 43
        },
        "target": [
          15,
          32
        ]
      },
      {
        "name": "North cutting studio",
        "uses": [
          "cutting"
        ],
        "bounds": {
          "x0": 36,
          "x1": 51,
          "z0": 6,
          "z1": 20
        },
        "target": [
          44,
          14
        ]
      },
      {
        "name": "Central fitting and weaving studio",
        "uses": [
          "fitting-area",
          "weaving"
        ],
        "bounds": {
          "x0": 36,
          "x1": 51,
          "z0": 22,
          "z1": 44
        },
        "target": [
          44,
          33
        ]
      },
      {
        "name": "Northeast cloth stock pavilion",
        "uses": [
          "fabric-stock"
        ],
        "bounds": {
          "x0": 64,
          "x1": 80,
          "z0": 5,
          "z1": 15
        },
        "target": [
          72,
          11
        ]
      },
      {
        "name": "Northeast dye laboratory",
        "uses": [
          "dye-preparation"
        ],
        "bounds": {
          "x0": 64,
          "x1": 80,
          "z0": 17,
          "z1": 28
        },
        "target": [
          72,
          23
        ]
      },
      {
        "name": "Southeast sewing hall",
        "uses": [
          "finishing"
        ],
        "bounds": {
          "x0": 64,
          "x1": 82,
          "z0": 36,
          "z1": 47
        },
        "target": [
          73,
          42
        ]
      },
      {
        "name": "Southeast storage gallery",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 64,
          "x1": 82,
          "z0": 49,
          "z1": 61
        },
        "target": [
          74,
          56
        ]
      },
      {
        "name": "South dispatch pavilion",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 31,
          "x1": 51,
          "z0": 57,
          "z1": 65
        },
        "target": [
          41,
          61
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west entry"
      ],
      [
        "sales-floor",
        "fitting-area",
        "central bridge"
      ],
      [
        "fitting-area",
        "cutting",
        "screen"
      ],
      [
        "cutting",
        "fabric-stock",
        "north bridge"
      ],
      [
        "fabric-stock",
        "dye-preparation",
        "screen"
      ],
      [
        "fitting-area",
        "finishing",
        "south bridge"
      ],
      [
        "finishing",
        "storage",
        "screen"
      ],
      [
        "fitting-area",
        "dispatch",
        "rear neck"
      ]
    ],
    "signature": "Tall central loomhouse with three outward commercial wings, two separated east pavilions defining a broad bow-shaped courtyard and a rear dispatch annex."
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


export function getBuilderASession11(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
