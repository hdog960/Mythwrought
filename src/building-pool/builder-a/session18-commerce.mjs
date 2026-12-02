import {repairRoof} from './session09-roof-repairs.mjs';
// S18 original commercial architecture; isolated source candidates.
const SPECS=[
  {
    "category": "bookshop",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Rimepage Offset Lantern Library",
    "extents": {
      "x": 38,
      "y": 10,
      "z": 34
    },
    "parts": [
      [
        4,
        4,
        18,
        16
      ],
      [
        19,
        9,
        25,
        13
      ],
      [
        26,
        5,
        33,
        23
      ],
      [
        14,
        19,
        25,
        29
      ],
      [
        22,
        14,
        25,
        18
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        9,
        13,
        [
          10,
          11
        ]
      ],
      [
        "x",
        26,
        9,
        13,
        [
          10,
          11
        ]
      ],
      [
        "z",
        13,
        22,
        25,
        [
          23,
          24
        ]
      ],
      [
        "z",
        19,
        22,
        25,
        [
          23,
          24
        ]
      ]
    ],
    "entry": [
      [
        4,
        9
      ],
      [
        4,
        10
      ]
    ],
    "windows": [
      [
        4,
        6
      ],
      [
        4,
        14
      ],
      [
        8,
        4
      ],
      [
        14,
        4
      ],
      [
        8,
        16
      ],
      [
        15,
        16
      ],
      [
        18,
        6
      ],
      [
        26,
        6
      ],
      [
        29,
        5
      ],
      [
        33,
        8
      ],
      [
        33,
        15
      ],
      [
        33,
        21
      ],
      [
        29,
        23
      ],
      [
        14,
        21
      ],
      [
        14,
        26
      ],
      [
        18,
        29
      ],
      [
        23,
        29
      ],
      [
        25,
        26
      ]
    ],
    "posts": [
      [
        9,
        8
      ],
      [
        14,
        12
      ],
      [
        29,
        9
      ],
      [
        29,
        17
      ],
      [
        18,
        23
      ],
      [
        22,
        26
      ]
    ],
    "ridge": [
      [
        7,
        6,
        15,
        6
      ],
      [
        29,
        7,
        29,
        14
      ],
      [
        16,
        27,
        23,
        27
      ]
    ],
    "fixtures": [
      [
        8,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        14,
        7,
        "book-display",
        "pack5:087"
      ],
      [
        29,
        12,
        "reading-table",
        "pack4:059"
      ],
      [
        31,
        20,
        "book-display",
        "pack5:087"
      ],
      [
        17,
        25,
        "reading-bench",
        "pack4:058"
      ],
      [
        22,
        21,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        11,
        13,
        "unlit-lantern"
      ],
      [
        30,
        15,
        "unlit-lantern"
      ],
      [
        20,
        27,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West public book counter",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 5,
          "x1": 17,
          "z0": 5,
          "z1": 15
        },
        "target": [
          12,
          10
        ]
      },
      {
        "name": "East narrow reading gallery",
        "uses": [
          "reading-area",
          "bookshelves"
        ],
        "bounds": {
          "x0": 27,
          "x1": 32,
          "z0": 6,
          "z1": 22
        },
        "target": [
          30,
          14
        ]
      },
      {
        "name": "South offset manuscript reserve",
        "uses": [
          "storage",
          "bookshelves"
        ],
        "bounds": {
          "x0": 15,
          "x1": 24,
          "z0": 20,
          "z1": 28
        },
        "target": [
          20,
          23
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired entry"
      ],
      [
        "sales-floor",
        "reading-area",
        "upper neck"
      ],
      [
        "sales-floor",
        "storage",
        "lower offset neck"
      ]
    ],
    "signature": "Three unequal snowbound reading chambers forming a stepped open court with a narrow forked connecting neck."
  },
  {
    "category": "bookshop",
    "biome": "desert",
    "size": "large",
    "variation": 2,
    "title": "Dunereed Twin-Court Archive",
    "extents": {
      "x": 86,
      "y": 10,
      "z": 62
    },
    "parts": [
      [
        5,
        5,
        27,
        23
      ],
      [
        28,
        10,
        43,
        16
      ],
      [
        44,
        4,
        66,
        25
      ],
      [
        47,
        26,
        54,
        34
      ],
      [
        32,
        35,
        62,
        53
      ],
      [
        17,
        42,
        31,
        48
      ],
      [
        5,
        30,
        16,
        56
      ],
      [
        67,
        14,
        80,
        20
      ],
      [
        71,
        21,
        80,
        38
      ]
    ],
    "partitions": [
      [
        "x",
        27,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        44,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "z",
        25,
        47,
        54,
        [
          50,
          51
        ]
      ],
      [
        "z",
        35,
        47,
        54,
        [
          50,
          51
        ]
      ],
      [
        "x",
        32,
        42,
        48,
        [
          45,
          46
        ]
      ],
      [
        "x",
        16,
        42,
        48,
        [
          45,
          46
        ]
      ],
      [
        "x",
        66,
        14,
        20,
        [
          17,
          18
        ]
      ],
      [
        "z",
        20,
        71,
        80,
        [
          75,
          76
        ]
      ],
      [
        "z",
        16,
        6,
        26,
        [
          14,
          15
        ]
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
    "windows": [
      [
        5,
        7
      ],
      [
        5,
        20
      ],
      [
        10,
        5
      ],
      [
        20,
        5
      ],
      [
        26,
        5
      ],
      [
        10,
        23
      ],
      [
        22,
        23
      ],
      [
        44,
        6
      ],
      [
        49,
        4
      ],
      [
        60,
        4
      ],
      [
        66,
        8
      ],
      [
        66,
        23
      ],
      [
        45,
        25
      ],
      [
        59,
        25
      ],
      [
        47,
        29
      ],
      [
        54,
        31
      ],
      [
        32,
        37
      ],
      [
        36,
        35
      ],
      [
        43,
        35
      ],
      [
        61,
        35
      ],
      [
        62,
        40
      ],
      [
        62,
        49
      ],
      [
        37,
        53
      ],
      [
        49,
        53
      ],
      [
        58,
        53
      ],
      [
        5,
        33
      ],
      [
        5,
        43
      ],
      [
        5,
        53
      ],
      [
        10,
        56
      ],
      [
        15,
        56
      ],
      [
        16,
        33
      ],
      [
        16,
        39
      ],
      [
        22,
        42
      ],
      [
        25,
        48
      ],
      [
        71,
        23
      ],
      [
        71,
        31
      ],
      [
        80,
        25
      ],
      [
        80,
        34
      ],
      [
        75,
        38
      ]
    ],
    "posts": [
      [
        10,
        9
      ],
      [
        20,
        11
      ],
      [
        10,
        20
      ],
      [
        21,
        20
      ],
      [
        34,
        13
      ],
      [
        49,
        9
      ],
      [
        60,
        9
      ],
      [
        49,
        20
      ],
      [
        60,
        21
      ],
      [
        50,
        30
      ],
      [
        38,
        40
      ],
      [
        48,
        40
      ],
      [
        57,
        48
      ],
      [
        39,
        49
      ],
      [
        24,
        45
      ],
      [
        10,
        36
      ],
      [
        10,
        50
      ],
      [
        74,
        17
      ],
      [
        75,
        29
      ],
      [
        75,
        35
      ]
    ],
    "ridge": [
      [
        8,
        7,
        24,
        7
      ],
      [
        8,
        21,
        24,
        21
      ],
      [
        47,
        7,
        63,
        7
      ],
      [
        47,
        23,
        63,
        23
      ],
      [
        35,
        51,
        59,
        51
      ],
      [
        8,
        33,
        8,
        53
      ],
      [
        77,
        24,
        77,
        35
      ]
    ],
    "fixtures": [
      [
        9,
        12,
        "service-counter",
        "pack5:086"
      ],
      [
        21,
        8,
        "book-display",
        "pack5:087"
      ],
      [
        9,
        19,
        "reading-bench",
        "pack4:058"
      ],
      [
        21,
        21,
        "book-display",
        "pack5:087"
      ],
      [
        49,
        13,
        "reading-table",
        "pack4:059"
      ],
      [
        60,
        13,
        "book-display",
        "pack5:087"
      ],
      [
        58,
        22,
        "stock-crate",
        "pack4:057"
      ],
      [
        37,
        44,
        "reading-table",
        "pack4:059"
      ],
      [
        45,
        49,
        "book-display",
        "pack5:087"
      ],
      [
        58,
        42,
        "reading-bench",
        "pack4:058"
      ],
      [
        9,
        39,
        "book-display",
        "pack5:087"
      ],
      [
        12,
        53,
        "stock-crate",
        "pack4:057"
      ],
      [
        77,
        28,
        "book-display",
        "pack5:087"
      ],
      [
        73,
        34,
        "reading-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        13,
        13,
        "unlit-lantern"
      ],
      [
        53,
        17,
        "unlit-lantern"
      ],
      [
        44,
        43,
        "unlit-lantern"
      ],
      [
        12,
        47,
        "unlit-lantern"
      ],
      [
        77,
        32,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West exchange gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 6,
          "x1": 26,
          "z0": 6,
          "z1": 15
        },
        "target": [
          16,
          12
        ]
      },
      {
        "name": "Southwest public reading bay",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 6,
          "x1": 26,
          "z0": 17,
          "z1": 22
        },
        "target": [
          16,
          20
        ]
      },
      {
        "name": "East manuscript exchange",
        "uses": [
          "bookshelves",
          "catalog"
        ],
        "bounds": {
          "x0": 45,
          "x1": 65,
          "z0": 5,
          "z1": 24
        },
        "target": [
          55,
          17
        ]
      },
      {
        "name": "Deep southern archive",
        "uses": [
          "archive",
          "reading-area"
        ],
        "bounds": {
          "x0": 33,
          "x1": 61,
          "z0": 36,
          "z1": 52
        },
        "target": [
          50,
          46
        ]
      },
      {
        "name": "West detached-looking reserve",
        "uses": [
          "storage",
          "bookshelves"
        ],
        "bounds": {
          "x0": 6,
          "x1": 15,
          "z0": 31,
          "z1": 55
        },
        "target": [
          11,
          45
        ]
      },
      {
        "name": "East reed reading spur",
        "uses": [
          "reading-area",
          "bookshelves"
        ],
        "bounds": {
          "x0": 72,
          "x1": 79,
          "z0": 22,
          "z1": 37
        },
        "target": [
          76,
          30
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired entry"
      ],
      [
        "sales-floor",
        "reading-area",
        "south screen"
      ],
      [
        "sales-floor",
        "catalog",
        "long eastern neck"
      ],
      [
        "catalog",
        "archive",
        "covered south neck"
      ],
      [
        "archive",
        "storage",
        "west reserve neck"
      ],
      [
        "catalog",
        "bookshelves",
        "east spur"
      ]
    ],
    "signature": "A broad desert archive with two open courts, long offset connected galleries and a detached-looking western reserve; east reading spur anchors an asymmetrical silhouette."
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





export function getBuilderASession18(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
