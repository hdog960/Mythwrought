import {repairRoof} from './session09-roof-repairs.mjs';
// S19 isolated original commercial designs.
const SPECS=[
  {
    "category": "market-square",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Alderwake Four-Way Exchange",
    "extents": {
      "x": 84,
      "y": 10,
      "z": 54
    },
    "parts": [
      [
        25,
        18,
        52,
        42
      ],
      [
        4,
        24,
        19,
        48
      ],
      [
        20,
        30,
        24,
        36
      ],
      [
        53,
        23,
        61,
        31
      ],
      [
        62,
        8,
        78,
        38
      ],
      [
        31,
        4,
        45,
        13
      ],
      [
        35,
        14,
        41,
        17
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        30,
        36,
        [
          32,
          33
        ]
      ],
      [
        "x",
        19,
        30,
        36,
        [
          32,
          33
        ]
      ],
      [
        "x",
        52,
        23,
        31,
        [
          26,
          27
        ]
      ],
      [
        "x",
        62,
        23,
        31,
        [
          26,
          27
        ]
      ],
      [
        "z",
        18,
        35,
        41,
        [
          37,
          38
        ]
      ],
      [
        "z",
        13,
        35,
        41,
        [
          37,
          38
        ]
      ],
      [
        "z",
        36,
        26,
        51,
        [
          36,
          37
        ]
      ]
    ],
    "entry": [
      [
        36,
        42
      ],
      [
        37,
        42
      ]
    ],
    "windows": [
      [
        28,
        18
      ],
      [
        32,
        18
      ],
      [
        46,
        18
      ],
      [
        49,
        18
      ],
      [
        25,
        23
      ],
      [
        25,
        40
      ],
      [
        28,
        42
      ],
      [
        32,
        42
      ],
      [
        42,
        42
      ],
      [
        48,
        42
      ],
      [
        52,
        37
      ],
      [
        4,
        27
      ],
      [
        4,
        34
      ],
      [
        4,
        43
      ],
      [
        9,
        24
      ],
      [
        15,
        24
      ],
      [
        9,
        48
      ],
      [
        15,
        48
      ],
      [
        19,
        26
      ],
      [
        19,
        42
      ],
      [
        62,
        12
      ],
      [
        62,
        19
      ],
      [
        62,
        35
      ],
      [
        68,
        8
      ],
      [
        74,
        8
      ],
      [
        78,
        13
      ],
      [
        78,
        22
      ],
      [
        78,
        33
      ],
      [
        67,
        38
      ],
      [
        73,
        38
      ],
      [
        31,
        7
      ],
      [
        31,
        11
      ],
      [
        35,
        4
      ],
      [
        41,
        4
      ],
      [
        45,
        7
      ],
      [
        45,
        11
      ]
    ],
    "posts": [
      [
        30,
        23
      ],
      [
        43,
        23
      ],
      [
        30,
        32
      ],
      [
        45,
        32
      ],
      [
        30,
        39
      ],
      [
        46,
        39
      ],
      [
        8,
        29
      ],
      [
        15,
        29
      ],
      [
        8,
        43
      ],
      [
        15,
        43
      ],
      [
        66,
        13
      ],
      [
        74,
        13
      ],
      [
        66,
        24
      ],
      [
        74,
        24
      ],
      [
        66,
        34
      ],
      [
        74,
        34
      ],
      [
        34,
        8
      ],
      [
        42,
        8
      ]
    ],
    "ridge": [
      [
        27,
        20,
        49,
        20
      ],
      [
        27,
        40,
        49,
        40
      ],
      [
        6,
        26,
        17,
        26
      ],
      [
        6,
        46,
        17,
        46
      ],
      [
        76,
        10,
        76,
        36
      ],
      [
        64,
        10,
        64,
        36
      ],
      [
        33,
        6,
        43,
        6
      ]
    ],
    "fixtures": [
      [
        32,
        25,
        "service-counter",
        "pack5:086"
      ],
      [
        47,
        27,
        "vendor-stall",
        "pack5:087"
      ],
      [
        29,
        38,
        "public-bench",
        "pack4:058"
      ],
      [
        48,
        39,
        "public-bench",
        "pack4:058"
      ],
      [
        10,
        32,
        "vendor-display",
        "pack5:087"
      ],
      [
        13,
        40,
        "vendor-display",
        "pack5:087"
      ],
      [
        69,
        16,
        "vendor-display",
        "pack5:087"
      ],
      [
        71,
        29,
        "vendor-display",
        "pack5:087"
      ],
      [
        39,
        9,
        "service-counter",
        "pack5:086"
      ]
    ],
    "decor": [
      [
        38,
        29,
        "unlit-lantern"
      ],
      [
        40,
        39,
        "unlit-lantern"
      ],
      [
        11,
        36,
        "unlit-lantern"
      ],
      [
        70,
        21,
        "unlit-lantern"
      ],
      [
        37,
        10,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Main covered public exchange",
        "uses": [
          "square",
          "public-circulation"
        ],
        "bounds": {
          "x0": 26,
          "x1": 51,
          "z0": 19,
          "z1": 35
        },
        "target": [
          38,
          30
        ]
      },
      {
        "name": "South arrival gallery",
        "uses": [
          "arrival",
          "public-circulation"
        ],
        "bounds": {
          "x0": 26,
          "x1": 51,
          "z0": 37,
          "z1": 41
        },
        "target": [
          38,
          40
        ]
      },
      {
        "name": "West produce stalls",
        "uses": [
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 5,
          "x1": 18,
          "z0": 25,
          "z1": 47
        },
        "target": [
          12,
          35
        ]
      },
      {
        "name": "East artisan stalls",
        "uses": [
          "artisan-stalls",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 63,
          "x1": 77,
          "z0": 9,
          "z1": 37
        },
        "target": [
          70,
          26
        ]
      },
      {
        "name": "North weighing annex",
        "uses": [
          "weighing",
          "service-counter"
        ],
        "bounds": {
          "x0": 32,
          "x1": 44,
          "z0": 5,
          "z1": 12
        },
        "target": [
          38,
          8
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "arrival",
        "south entry"
      ],
      [
        "arrival",
        "square",
        "screen passage"
      ],
      [
        "square",
        "vendor-stalls",
        "west covered neck"
      ],
      [
        "square",
        "artisan-stalls",
        "east covered neck"
      ],
      [
        "square",
        "weighing",
        "north neck"
      ]
    ],
    "signature": "Four offset covered market arms surrounding open exterior corners, a south entry screen, deep west produce stalls and tall east artisan hall."
  },
  {
    "category": "jeweler",
    "biome": "snow",
    "size": "large",
    "variation": 1,
    "title": "Silversleet Crescent Assay House",
    "extents": {
      "x": 68,
      "y": 10,
      "z": 60
    },
    "parts": [
      [
        5,
        6,
        24,
        34
      ],
      [
        25,
        15,
        39,
        21
      ],
      [
        40,
        10,
        62,
        27
      ],
      [
        43,
        28,
        49,
        34
      ],
      [
        31,
        35,
        57,
        50
      ],
      [
        11,
        40,
        30,
        47
      ],
      [
        4,
        36,
        10,
        54
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        15,
        21,
        [
          17,
          18
        ]
      ],
      [
        "x",
        40,
        15,
        21,
        [
          17,
          18
        ]
      ],
      [
        "z",
        27,
        43,
        49,
        [
          45,
          46
        ]
      ],
      [
        "z",
        35,
        43,
        49,
        [
          45,
          46
        ]
      ],
      [
        "x",
        31,
        40,
        47,
        [
          43,
          44
        ]
      ],
      [
        "x",
        10,
        40,
        47,
        [
          43,
          44
        ]
      ],
      [
        "z",
        24,
        6,
        23,
        [
          14,
          15
        ]
      ]
    ],
    "entry": [
      [
        5,
        17
      ],
      [
        5,
        18
      ]
    ],
    "windows": [
      [
        5,
        9
      ],
      [
        5,
        13
      ],
      [
        5,
        22
      ],
      [
        5,
        28
      ],
      [
        5,
        32
      ],
      [
        9,
        6
      ],
      [
        15,
        6
      ],
      [
        21,
        6
      ],
      [
        24,
        10
      ],
      [
        24,
        27
      ],
      [
        10,
        34
      ],
      [
        18,
        34
      ],
      [
        40,
        12
      ],
      [
        40,
        24
      ],
      [
        45,
        10
      ],
      [
        51,
        10
      ],
      [
        58,
        10
      ],
      [
        62,
        14
      ],
      [
        62,
        20
      ],
      [
        62,
        25
      ],
      [
        53,
        27
      ],
      [
        58,
        27
      ],
      [
        34,
        35
      ],
      [
        39,
        35
      ],
      [
        53,
        35
      ],
      [
        57,
        39
      ],
      [
        57,
        45
      ],
      [
        34,
        50
      ],
      [
        41,
        50
      ],
      [
        49,
        50
      ],
      [
        54,
        50
      ],
      [
        4,
        39
      ],
      [
        4,
        46
      ],
      [
        4,
        51
      ],
      [
        7,
        36
      ],
      [
        7,
        54
      ]
    ],
    "posts": [
      [
        9,
        10
      ],
      [
        20,
        10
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
        9,
        29
      ],
      [
        20,
        29
      ],
      [
        44,
        13
      ],
      [
        58,
        13
      ],
      [
        44,
        23
      ],
      [
        58,
        23
      ],
      [
        35,
        38
      ],
      [
        53,
        38
      ],
      [
        35,
        47
      ],
      [
        53,
        47
      ],
      [
        45,
        44
      ],
      [
        7,
        39
      ],
      [
        7,
        49
      ],
      [
        20,
        43
      ]
    ],
    "ridge": [
      [
        7,
        8,
        22,
        8
      ],
      [
        7,
        32,
        22,
        32
      ],
      [
        42,
        12,
        60,
        12
      ],
      [
        42,
        25,
        60,
        25
      ],
      [
        33,
        48,
        55,
        48
      ],
      [
        6,
        38,
        6,
        52
      ]
    ],
    "fixtures": [
      [
        11,
        13,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        15,
        "jewelry-display",
        "pack5:087"
      ],
      [
        12,
        28,
        "jewelry-display",
        "pack5:087"
      ],
      [
        21,
        31,
        "reading-bench",
        "pack4:058"
      ],
      [
        48,
        14,
        "jewelry-display",
        "pack5:087"
      ],
      [
        54,
        22,
        "worktable",
        "pack4:059"
      ],
      [
        39,
        42,
        "assay-table",
        "pack4:059"
      ],
      [
        50,
        45,
        "secure-stock",
        "pack4:057"
      ],
      [
        7,
        47,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        12,
        "unlit-lantern"
      ],
      [
        16,
        30,
        "unlit-lantern"
      ],
      [
        51,
        18,
        "unlit-lantern"
      ],
      [
        43,
        40,
        "unlit-lantern"
      ],
      [
        8,
        51,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West snowbound sales gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 6,
          "x1": 23,
          "z0": 7,
          "z1": 23
        },
        "target": [
          15,
          18
        ]
      },
      {
        "name": "Southwest private display",
        "uses": [
          "private-display",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 6,
          "x1": 23,
          "z0": 25,
          "z1": 33
        },
        "target": [
          16,
          28
        ]
      },
      {
        "name": "East jeweler workshop",
        "uses": [
          "workshop",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 41,
          "x1": 61,
          "z0": 11,
          "z1": 26
        },
        "target": [
          51,
          21
        ]
      },
      {
        "name": "South enclosed assay workroom",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 32,
          "x1": 56,
          "z0": 36,
          "z1": 49
        },
        "target": [
          46,
          43
        ]
      },
      {
        "name": "West narrow secure reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 5,
          "x1": 9,
          "z0": 37,
          "z1": 53
        },
        "target": [
          8,
          44
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired door"
      ],
      [
        "sales-floor",
        "private-display",
        "south screen"
      ],
      [
        "sales-floor",
        "workshop",
        "long eastern neck"
      ],
      [
        "workshop",
        "secure-workroom",
        "southern turning neck"
      ],
      [
        "secure-workroom",
        "storage",
        "west reserve corridor"
      ]
    ],
    "signature": "Snowbound crescent of staggered jeweler halls around a deep open external court, with a winding return to a narrow secure reserve."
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





export function getBuilderASession19(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
