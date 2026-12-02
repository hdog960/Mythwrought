import {repairRoof} from './session09-roof-repairs.mjs';
// S41 isolated original coordinate plans.
const SPECS=[
  {
    "category": "bakery",
    "biome": "desert",
    "size": "large",
    "variation": 2,
    "title": "Sunspire Caravan Bakehouse",
    "extents": {
      "x": 96,
      "y": 10,
      "z": 88
    },
    "parts": [
      [
        12,
        8,
        48,
        25
      ],
      [
        12,
        26,
        27,
        58
      ],
      [
        28,
        45,
        60,
        58
      ],
      [
        49,
        15,
        76,
        25
      ],
      [
        61,
        26,
        76,
        58
      ],
      [
        42,
        59,
        76,
        73
      ],
      [
        77,
        42,
        88,
        58
      ]
    ],
    "partitions": [
      [
        "z",
        25,
        12,
        27,
        [
          20,
          21
        ]
      ],
      [
        "x",
        48,
        15,
        25,
        [
          20,
          21
        ]
      ],
      [
        "z",
        25,
        61,
        76,
        [
          67,
          68
        ]
      ],
      [
        "x",
        27,
        45,
        58,
        [
          51,
          52
        ]
      ],
      [
        "x",
        60,
        45,
        58,
        [
          51,
          52
        ]
      ],
      [
        "z",
        58,
        42,
        76,
        [
          54,
          55
        ]
      ],
      [
        "x",
        76,
        42,
        58,
        [
          48,
          49
        ]
      ]
    ],
    "entry": [
      [
        30,
        8
      ],
      [
        31,
        8
      ]
    ],
    "posts": [
      [
        17,
        13
      ],
      [
        28,
        14
      ],
      [
        39,
        13
      ],
      [
        18,
        21
      ],
      [
        42,
        21
      ],
      [
        17,
        32
      ],
      [
        23,
        40
      ],
      [
        17,
        49
      ],
      [
        23,
        54
      ],
      [
        33,
        50
      ],
      [
        43,
        53
      ],
      [
        54,
        49
      ],
      [
        54,
        20
      ],
      [
        69,
        20
      ],
      [
        65,
        32
      ],
      [
        72,
        39
      ],
      [
        65,
        47
      ],
      [
        71,
        54
      ],
      [
        47,
        65
      ],
      [
        58,
        65
      ],
      [
        69,
        68
      ],
      [
        81,
        46
      ],
      [
        84,
        54
      ]
    ],
    "ridge": [
      [
        14,
        10,
        46,
        10
      ],
      [
        14,
        23,
        46,
        23
      ],
      [
        14,
        28,
        14,
        56
      ],
      [
        30,
        56,
        58,
        56
      ],
      [
        51,
        17,
        74,
        17
      ],
      [
        74,
        28,
        74,
        56
      ],
      [
        44,
        71,
        74,
        71
      ],
      [
        79,
        44,
        86,
        44
      ]
    ],
    "fixtures": [
      [
        18,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        41,
        16,
        "bread-display",
        "pack5:087"
      ],
      [
        68,
        33,
        "oven",
        "pack5:090"
      ],
      [
        20,
        39,
        "preparation-table",
        "pack4:059"
      ],
      [
        49,
        53,
        "stock-crate",
        "pack4:057"
      ],
      [
        58,
        69,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        18,
        "unlit-lantern"
      ],
      [
        46,
        18,
        "unlit-lantern"
      ],
      [
        14,
        42,
        "unlit-lantern"
      ],
      [
        25,
        55,
        "unlit-lantern"
      ],
      [
        58,
        46,
        "unlit-lantern"
      ],
      [
        74,
        31,
        "unlit-lantern"
      ],
      [
        74,
        55,
        "unlit-lantern"
      ],
      [
        44,
        67,
        "unlit-lantern"
      ],
      [
        86,
        55,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Caravan sales gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 13,
          "z0": 9,
          "x1": 47,
          "z1": 24
        },
        "target": [
          32,
          17
        ]
      },
      {
        "name": "West dough court",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 13,
          "z0": 27,
          "x1": 26,
          "z1": 57
        },
        "target": [
          21,
          45
        ]
      },
      {
        "name": "East oven gallery",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 62,
          "z0": 27,
          "x1": 75,
          "z1": 57
        },
        "target": [
          70,
          36
        ]
      },
      {
        "name": "South flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 43,
          "z0": 60,
          "x1": 75,
          "z1": 72
        },
        "target": [
          60,
          65
        ]
      }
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
        "west passage"
      ],
      [
        "sales-floor",
        "oven",
        "east gallery"
      ],
      [
        "food-preparation",
        "storage",
        "southern return"
      ],
      [
        "oven",
        "storage",
        "south stock entrance"
      ]
    ],
    "signature": "A wide shaded caravan sales gallery enclosing a rectangular open courtyard, with long independent preparation and oven wings and a broad southern flour reserve.",
    "windows": [
      [
        12,
        11
      ],
      [
        12,
        16
      ],
      [
        12,
        21
      ],
      [
        16,
        8
      ],
      [
        21,
        8
      ],
      [
        26,
        8
      ],
      [
        30,
        25
      ],
      [
        35,
        25
      ],
      [
        36,
        8
      ],
      [
        40,
        25
      ],
      [
        41,
        8
      ],
      [
        45,
        25
      ],
      [
        46,
        8
      ],
      [
        48,
        9
      ],
      [
        48,
        14
      ],
      [
        12,
        26
      ],
      [
        12,
        31
      ],
      [
        12,
        36
      ],
      [
        12,
        41
      ],
      [
        12,
        46
      ],
      [
        12,
        51
      ],
      [
        12,
        56
      ],
      [
        16,
        58
      ],
      [
        21,
        58
      ],
      [
        26,
        58
      ],
      [
        27,
        26
      ],
      [
        27,
        31
      ],
      [
        27,
        36
      ],
      [
        27,
        41
      ],
      [
        30,
        45
      ],
      [
        31,
        58
      ],
      [
        35,
        45
      ],
      [
        36,
        58
      ],
      [
        40,
        45
      ],
      [
        41,
        58
      ],
      [
        45,
        45
      ],
      [
        50,
        45
      ],
      [
        55,
        45
      ],
      [
        50,
        15
      ],
      [
        50,
        25
      ],
      [
        55,
        15
      ],
      [
        55,
        25
      ],
      [
        60,
        15
      ],
      [
        60,
        25
      ],
      [
        65,
        15
      ],
      [
        70,
        15
      ],
      [
        75,
        15
      ],
      [
        76,
        18
      ],
      [
        76,
        23
      ],
      [
        61,
        28
      ],
      [
        61,
        33
      ],
      [
        61,
        38
      ],
      [
        61,
        43
      ],
      [
        76,
        28
      ],
      [
        76,
        33
      ],
      [
        76,
        38
      ],
      [
        42,
        61
      ],
      [
        42,
        66
      ],
      [
        42,
        71
      ],
      [
        46,
        73
      ],
      [
        51,
        73
      ],
      [
        56,
        73
      ],
      [
        61,
        73
      ],
      [
        66,
        73
      ],
      [
        71,
        73
      ],
      [
        76,
        63
      ],
      [
        76,
        68
      ],
      [
        79,
        42
      ],
      [
        81,
        58
      ],
      [
        84,
        42
      ],
      [
        86,
        58
      ],
      [
        88,
        44
      ],
      [
        88,
        49
      ],
      [
        88,
        54
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 1,
    "title": "Fernspire Splitroot Apothecary",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        24,
        7,
        44,
        24
      ],
      [
        8,
        17,
        23,
        29
      ],
      [
        45,
        17,
        61,
        29
      ],
      [
        16,
        30,
        32,
        44
      ],
      [
        33,
        35,
        52,
        44
      ],
      [
        42,
        45,
        62,
        56
      ],
      [
        24,
        25,
        32,
        29
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        17,
        24,
        [
          20,
          21
        ]
      ],
      [
        "x",
        44,
        17,
        24,
        [
          20,
          21
        ]
      ],
      [
        "z",
        29,
        16,
        32,
        [
          20,
          21,
          27,
          28
        ]
      ],
      [
        "x",
        32,
        35,
        44,
        [
          39,
          40
        ]
      ],
      [
        "z",
        44,
        42,
        52,
        [
          46,
          47
        ]
      ]
    ],
    "entry": [
      [
        33,
        7
      ],
      [
        34,
        7
      ]
    ],
    "posts": [
      [
        28,
        12
      ],
      [
        40,
        12
      ],
      [
        29,
        21
      ],
      [
        40,
        21
      ],
      [
        12,
        21
      ],
      [
        19,
        25
      ],
      [
        49,
        21
      ],
      [
        57,
        25
      ],
      [
        20,
        34
      ],
      [
        27,
        39
      ],
      [
        37,
        39
      ],
      [
        48,
        39
      ],
      [
        46,
        49
      ],
      [
        56,
        51
      ]
    ],
    "ridge": [
      [
        26,
        9,
        42,
        9
      ],
      [
        26,
        22,
        42,
        22
      ],
      [
        10,
        19,
        21,
        19
      ],
      [
        47,
        19,
        59,
        19
      ],
      [
        18,
        42,
        30,
        42
      ],
      [
        35,
        37,
        50,
        37
      ],
      [
        44,
        54,
        60,
        54
      ]
    ],
    "fixtures": [
      [
        28,
        15,
        "service-counter",
        "pack5:086"
      ],
      [
        40,
        16,
        "vial-display",
        "pack5:087"
      ],
      [
        23,
        36,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        52,
        23,
        "preparation-table",
        "pack4:059"
      ],
      [
        54,
        50,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        26,
        18,
        "unlit-lantern"
      ],
      [
        42,
        18,
        "unlit-lantern"
      ],
      [
        10,
        26,
        "unlit-lantern"
      ],
      [
        59,
        26,
        "unlit-lantern"
      ],
      [
        18,
        40,
        "unlit-lantern"
      ],
      [
        49,
        42,
        "unlit-lantern"
      ],
      [
        60,
        54,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Root sales chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 25,
          "z0": 8,
          "x1": 43,
          "z1": 23
        },
        "target": [
          35,
          17
        ]
      },
      {
        "name": "West still chamber",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 17,
          "z0": 31,
          "x1": 31,
          "z1": 43
        },
        "target": [
          26,
          36
        ]
      },
      {
        "name": "East preparation spur",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 46,
          "z0": 18,
          "x1": 60,
          "z1": 28
        },
        "target": [
          55,
          22
        ]
      },
      {
        "name": "South reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 43,
          "z0": 46,
          "x1": 61,
          "z1": 55
        },
        "target": [
          52,
          52
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired entry"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "side wings and western lower passage"
      ],
      [
        "alchemy-workspace",
        "storage",
        "south eastern return"
      ]
    ],
    "signature": "A forked canopy-facing sales chamber with split east and west preparation branches, a lower still chamber and an offset southeast reserve.",
    "windows": [
      [
        24,
        12
      ],
      [
        29,
        7
      ],
      [
        33,
        24
      ],
      [
        38,
        24
      ],
      [
        39,
        7
      ],
      [
        43,
        24
      ],
      [
        44,
        12
      ],
      [
        8,
        19
      ],
      [
        8,
        24
      ],
      [
        9,
        17
      ],
      [
        13,
        29
      ],
      [
        14,
        17
      ],
      [
        19,
        17
      ],
      [
        45,
        25
      ],
      [
        48,
        29
      ],
      [
        49,
        17
      ],
      [
        53,
        29
      ],
      [
        54,
        17
      ],
      [
        58,
        29
      ],
      [
        59,
        17
      ],
      [
        61,
        18
      ],
      [
        61,
        23
      ],
      [
        61,
        28
      ],
      [
        16,
        33
      ],
      [
        16,
        38
      ],
      [
        16,
        43
      ],
      [
        18,
        44
      ],
      [
        23,
        44
      ],
      [
        28,
        44
      ],
      [
        32,
        31
      ],
      [
        33,
        44
      ],
      [
        35,
        35
      ],
      [
        38,
        44
      ],
      [
        40,
        35
      ],
      [
        45,
        35
      ],
      [
        50,
        35
      ],
      [
        52,
        36
      ],
      [
        52,
        41
      ],
      [
        42,
        46
      ],
      [
        42,
        51
      ],
      [
        47,
        56
      ],
      [
        52,
        56
      ],
      [
        55,
        45
      ],
      [
        57,
        56
      ],
      [
        60,
        45
      ],
      [
        62,
        46
      ],
      [
        62,
        51
      ],
      [
        32,
        26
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
export function getBuilderASession41(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
