import {repairRoof} from './session09-roof-repairs.mjs';
// S33 isolated original 2A designs.
const SPECS=[
  {
    "category": "general-store",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 4,
    "title": "Moonwillow Three-Court Emporium",
    "extents": {
      "x": 78,
      "y": 10,
      "z": 70
    },
    "parts": [
      [
        7,
        6,
        27,
        24
      ],
      [
        28,
        12,
        49,
        20
      ],
      [
        50,
        6,
        69,
        29
      ],
      [
        10,
        25,
        20,
        44
      ],
      [
        7,
        45,
        35,
        58
      ],
      [
        36,
        49,
        51,
        57
      ],
      [
        52,
        40,
        69,
        58
      ],
      [
        59,
        30,
        69,
        39
      ]
    ],
    "partitions": [
      [
        "x",
        27,
        12,
        20,
        [
          15,
          16
        ]
      ],
      [
        "x",
        50,
        12,
        20,
        [
          15,
          16
        ]
      ],
      [
        "z",
        24,
        10,
        20,
        [
          14,
          15
        ]
      ],
      [
        "z",
        45,
        10,
        20,
        [
          14,
          15
        ]
      ],
      [
        "x",
        35,
        49,
        57,
        [
          53,
          54
        ]
      ],
      [
        "x",
        52,
        49,
        57,
        [
          53,
          54
        ]
      ],
      [
        "z",
        29,
        59,
        69,
        [
          63,
          64
        ]
      ],
      [
        "z",
        40,
        59,
        69,
        [
          63,
          64
        ]
      ]
    ],
    "entry": [
      [
        15,
        6
      ],
      [
        16,
        6
      ]
    ],
    "posts": [
      [
        12,
        12
      ],
      [
        22,
        12
      ],
      [
        12,
        20
      ],
      [
        22,
        20
      ],
      [
        33,
        16
      ],
      [
        43,
        16
      ],
      [
        55,
        12
      ],
      [
        64,
        12
      ],
      [
        55,
        23
      ],
      [
        64,
        23
      ],
      [
        15,
        34
      ],
      [
        12,
        50
      ],
      [
        22,
        53
      ],
      [
        30,
        53
      ],
      [
        43,
        53
      ],
      [
        57,
        45
      ],
      [
        64,
        53
      ],
      [
        64,
        35
      ]
    ],
    "ridge": [
      [
        9,
        8,
        25,
        8
      ],
      [
        9,
        22,
        25,
        22
      ],
      [
        52,
        8,
        67,
        8
      ],
      [
        52,
        27,
        67,
        27
      ],
      [
        9,
        56,
        33,
        56
      ],
      [
        54,
        56,
        67,
        56
      ]
    ],
    "fixtures": [
      [
        10,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        23,
        10,
        "display-shelves",
        "pack5:087"
      ],
      [
        54,
        18,
        "display-shelves",
        "pack5:087"
      ],
      [
        63,
        24,
        "stock-crate",
        "pack4:057"
      ],
      [
        12,
        55,
        "stock-crate",
        "pack4:057"
      ],
      [
        25,
        49,
        "preparation-table",
        "pack4:059"
      ],
      [
        55,
        51,
        "stock-crate",
        "pack4:057"
      ],
      [
        63,
        47,
        "display-shelves",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        9,
        10,
        "unlit-lantern"
      ],
      [
        25,
        20,
        "unlit-lantern"
      ],
      [
        52,
        12,
        "unlit-lantern"
      ],
      [
        67,
        20,
        "unlit-lantern"
      ],
      [
        9,
        47,
        "unlit-lantern"
      ],
      [
        33,
        55,
        "unlit-lantern"
      ],
      [
        54,
        42,
        "unlit-lantern"
      ],
      [
        67,
        55,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West lantern market",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 7,
          "x1": 26,
          "z1": 23
        },
        "target": [
          17,
          17
        ]
      },
      {
        "name": "East enchanted wares hall",
        "uses": [
          "sales-floor",
          "display-shelves"
        ],
        "bounds": {
          "x0": 51,
          "z0": 7,
          "x1": 68,
          "z1": 28
        },
        "target": [
          60,
          18
        ]
      },
      {
        "name": "Southern warehouse",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 8,
          "z0": 46,
          "x1": 34,
          "z1": 57
        },
        "target": [
          21,
          52
        ]
      },
      {
        "name": "East reserve gallery",
        "uses": [
          "storage",
          "display-shelves"
        ],
        "bounds": {
          "x0": 53,
          "z0": 41,
          "x1": 68,
          "z1": 57
        },
        "target": [
          61,
          49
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
        "display-shelves",
        "covered east arcade"
      ],
      [
        "sales-floor",
        "storage",
        "south lantern passage"
      ],
      [
        "display-shelves",
        "storage",
        "east reserve corridor"
      ]
    ],
    "signature": "A ring of four broad halls around an open forest court, linked by narrow offset covered passages and a southern stock arcade.",
    "windows": [
      [
        7,
        8
      ],
      [
        7,
        13
      ],
      [
        7,
        18
      ],
      [
        7,
        23
      ],
      [
        9,
        6
      ],
      [
        14,
        6
      ],
      [
        19,
        6
      ],
      [
        21,
        24
      ],
      [
        24,
        6
      ],
      [
        26,
        24
      ],
      [
        27,
        8
      ],
      [
        27,
        23
      ],
      [
        28,
        12
      ],
      [
        30,
        20
      ],
      [
        33,
        12
      ],
      [
        35,
        20
      ],
      [
        38,
        12
      ],
      [
        40,
        20
      ],
      [
        43,
        12
      ],
      [
        45,
        20
      ],
      [
        48,
        12
      ],
      [
        50,
        10
      ],
      [
        50,
        25
      ],
      [
        51,
        29
      ],
      [
        54,
        6
      ],
      [
        56,
        29
      ],
      [
        59,
        6
      ],
      [
        64,
        6
      ],
      [
        69,
        11
      ],
      [
        69,
        16
      ],
      [
        69,
        21
      ],
      [
        69,
        26
      ],
      [
        10,
        25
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
        20,
        25
      ],
      [
        20,
        30
      ],
      [
        20,
        35
      ],
      [
        20,
        40
      ],
      [
        7,
        48
      ],
      [
        7,
        53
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
        25,
        45
      ],
      [
        27,
        58
      ],
      [
        30,
        45
      ],
      [
        32,
        58
      ],
      [
        36,
        49
      ],
      [
        38,
        57
      ],
      [
        41,
        49
      ],
      [
        43,
        57
      ],
      [
        46,
        49
      ],
      [
        48,
        57
      ],
      [
        51,
        49
      ],
      [
        52,
        43
      ],
      [
        52,
        48
      ],
      [
        55,
        40
      ],
      [
        57,
        58
      ],
      [
        62,
        58
      ],
      [
        67,
        58
      ],
      [
        69,
        41
      ],
      [
        69,
        46
      ],
      [
        69,
        51
      ],
      [
        69,
        56
      ],
      [
        59,
        31
      ],
      [
        59,
        36
      ],
      [
        69,
        31
      ],
      [
        69,
        36
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Dunebloom Amberstill Apothecary",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 50
    },
    "parts": [
      [
        7,
        5,
        26,
        21
      ],
      [
        27,
        11,
        35,
        18
      ],
      [
        36,
        6,
        51,
        26
      ],
      [
        41,
        27,
        49,
        33
      ],
      [
        23,
        34,
        49,
        41
      ],
      [
        7,
        29,
        22,
        41
      ],
      [
        12,
        22,
        20,
        28
      ]
    ],
    "partitions": [
      [
        "x",
        26,
        11,
        18,
        [
          14,
          15
        ]
      ],
      [
        "x",
        36,
        11,
        18,
        [
          14,
          15
        ]
      ],
      [
        "z",
        21,
        12,
        20,
        [
          15,
          16
        ]
      ],
      [
        "z",
        29,
        12,
        20,
        [
          15,
          16
        ]
      ],
      [
        "x",
        22,
        34,
        41,
        [
          37,
          38
        ]
      ],
      [
        "z",
        26,
        41,
        49,
        [
          44,
          45
        ]
      ],
      [
        "z",
        34,
        41,
        49,
        [
          44,
          45
        ]
      ]
    ],
    "entry": [
      [
        15,
        5
      ],
      [
        16,
        5
      ]
    ],
    "posts": [
      [
        12,
        11
      ],
      [
        21,
        15
      ],
      [
        31,
        15
      ],
      [
        40,
        12
      ],
      [
        46,
        20
      ],
      [
        45,
        30
      ],
      [
        28,
        37
      ],
      [
        39,
        38
      ],
      [
        12,
        34
      ],
      [
        18,
        37
      ],
      [
        16,
        25
      ]
    ],
    "ridge": [
      [
        9,
        7,
        24,
        7
      ],
      [
        9,
        19,
        24,
        19
      ],
      [
        38,
        8,
        49,
        8
      ],
      [
        38,
        24,
        49,
        24
      ],
      [
        25,
        39,
        47,
        39
      ],
      [
        9,
        39,
        20,
        39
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
        22,
        9,
        "potion-display",
        "pack5:087"
      ],
      [
        44,
        15,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        39,
        23,
        "preparation-table",
        "pack4:059"
      ],
      [
        29,
        36,
        "stock-crate",
        "pack4:057"
      ],
      [
        11,
        38,
        "stock-crate",
        "pack4:057"
      ],
      [
        19,
        32,
        "preparation-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        9,
        8,
        "unlit-lantern"
      ],
      [
        24,
        18,
        "unlit-lantern"
      ],
      [
        38,
        10,
        "unlit-lantern"
      ],
      [
        49,
        22,
        "unlit-lantern"
      ],
      [
        25,
        36,
        "unlit-lantern"
      ],
      [
        9,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Amber public counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 6,
          "x1": 25,
          "z1": 20
        },
        "target": [
          18,
          13
        ]
      },
      {
        "name": "East distillation hall",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 37,
          "z0": 7,
          "x1": 50,
          "z1": 25
        },
        "target": [
          45,
          18
        ]
      },
      {
        "name": "South ingredient reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 24,
          "z0": 35,
          "x1": 48,
          "z1": 40
        },
        "target": [
          34,
          37
        ]
      },
      {
        "name": "West bottle reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 8,
          "z0": 30,
          "x1": 21,
          "z1": 40
        },
        "target": [
          15,
          35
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
        "alchemy-workspace",
        "east covered neck"
      ],
      [
        "alchemy-workspace",
        "storage",
        "south return passage"
      ],
      [
        "sales-floor",
        "storage",
        "west bottle passage"
      ]
    ],
    "signature": "A desert amber apothecary with an offset eastern distillation chamber and long southern ingredient gallery enclosing an open dry court.",
    "windows": [
      [
        7,
        8
      ],
      [
        7,
        13
      ],
      [
        7,
        18
      ],
      [
        9,
        21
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
        24,
        21
      ],
      [
        25,
        5
      ],
      [
        26,
        9
      ],
      [
        26,
        19
      ],
      [
        27,
        18
      ],
      [
        29,
        11
      ],
      [
        32,
        18
      ],
      [
        34,
        11
      ],
      [
        36,
        9
      ],
      [
        36,
        19
      ],
      [
        36,
        24
      ],
      [
        39,
        6
      ],
      [
        39,
        26
      ],
      [
        44,
        6
      ],
      [
        49,
        6
      ],
      [
        51,
        9
      ],
      [
        51,
        14
      ],
      [
        51,
        19
      ],
      [
        51,
        24
      ],
      [
        41,
        29
      ],
      [
        49,
        31
      ],
      [
        24,
        41
      ],
      [
        26,
        34
      ],
      [
        29,
        41
      ],
      [
        31,
        34
      ],
      [
        34,
        41
      ],
      [
        36,
        34
      ],
      [
        39,
        41
      ],
      [
        44,
        41
      ],
      [
        49,
        36
      ],
      [
        7,
        33
      ],
      [
        7,
        38
      ],
      [
        9,
        41
      ],
      [
        11,
        29
      ],
      [
        14,
        41
      ],
      [
        19,
        41
      ],
      [
        21,
        29
      ],
      [
        22,
        33
      ],
      [
        12,
        23
      ],
      [
        12,
        28
      ],
      [
        20,
        25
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
export function getBuilderASession33(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
