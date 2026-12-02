import {repairRoof} from './session09-roof-repairs.mjs';
// S24 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "bakery",
    "biome": "mountain",
    "size": "small",
    "variation": 1,
    "title": "Embercrust Ridgefold Bakery",
    "extents": {
      "x": 38,
      "y": 10,
      "z": 37
    },
    "parts": [
      [
        4,
        5,
        20,
        17
      ],
      [
        12,
        18,
        17,
        23
      ],
      [
        8,
        24,
        23,
        32
      ],
      [
        21,
        8,
        26,
        13
      ],
      [
        27,
        3,
        34,
        21
      ]
    ],
    "partitions": [
      [
        "z",
        17,
        12,
        17,
        [
          14,
          15
        ]
      ],
      [
        "z",
        24,
        12,
        17,
        [
          14,
          15
        ]
      ],
      [
        "x",
        20,
        8,
        13,
        [
          10,
          11
        ]
      ],
      [
        "x",
        27,
        8,
        13,
        [
          10,
          11
        ]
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
    "posts": [
      [
        8,
        8
      ],
      [
        17,
        14
      ],
      [
        12,
        27
      ],
      [
        20,
        29
      ],
      [
        30,
        6
      ],
      [
        31,
        17
      ]
    ],
    "ridge": [
      [
        6,
        7,
        18,
        7
      ],
      [
        10,
        26,
        21,
        26
      ],
      [
        29,
        5,
        32,
        5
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
        15,
        10,
        "bread-display",
        "pack5:087"
      ],
      [
        15,
        28,
        "preparation-table",
        "pack4:059"
      ],
      [
        19,
        27,
        "stock-crate",
        "pack4:057"
      ],
      [
        30,
        11,
        "bread-display",
        "pack5:087"
      ],
      [
        10,
        29,
        "unlit-oven",
        "pack5:090"
      ]
    ],
    "decor": [
      [
        12,
        8,
        "unlit-lantern"
      ],
      [
        17,
        29,
        "unlit-lantern"
      ],
      [
        31,
        14,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Ridgefront bread counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "x1": 19,
          "z0": 6,
          "z1": 16
        },
        "target": [
          12,
          13
        ]
      },
      {
        "name": "Rear oven and dough preparation chamber",
        "uses": [
          "oven",
          "food-preparation",
          "storage"
        ],
        "bounds": {
          "x0": 9,
          "x1": 22,
          "z0": 25,
          "z1": 31
        },
        "target": [
          16,
          30
        ]
      },
      {
        "name": "Narrow sheltered display gallery",
        "uses": [
          "bread-display"
        ],
        "bounds": {
          "x0": 28,
          "x1": 33,
          "z0": 4,
          "z1": 20
        },
        "target": [
          30,
          15
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired opening"
      ],
      [
        "sales-floor",
        "food-preparation",
        "south neck"
      ],
      [
        "sales-floor",
        "bread-display",
        "east neck"
      ]
    ],
    "signature": "Three unequal folded halls with a short rear oven and preparation branch and tall narrow eastern display wing; unlit static oven, no cooking runtime.",
    "windows": [
      [
        4,
        7
      ],
      [
        7,
        5
      ],
      [
        7,
        17
      ],
      [
        12,
        5
      ],
      [
        17,
        5
      ],
      [
        20,
        7
      ],
      [
        12,
        22
      ],
      [
        17,
        22
      ],
      [
        8,
        27
      ],
      [
        12,
        32
      ],
      [
        17,
        32
      ],
      [
        22,
        24
      ],
      [
        22,
        32
      ],
      [
        23,
        27
      ],
      [
        22,
        8
      ],
      [
        22,
        13
      ],
      [
        27,
        7
      ],
      [
        27,
        17
      ],
      [
        32,
        3
      ],
      [
        32,
        21
      ],
      [
        34,
        7
      ],
      [
        34,
        12
      ],
      [
        34,
        17
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "snow",
    "size": "medium",
    "variation": 2,
    "title": "Frostvial Crescent Dispensary",
    "extents": {
      "x": 65,
      "y": 10,
      "z": 53
    },
    "parts": [
      [
        7,
        7,
        28,
        24
      ],
      [
        29,
        14,
        36,
        20
      ],
      [
        37,
        5,
        57,
        31
      ],
      [
        43,
        32,
        49,
        38
      ],
      [
        28,
        39,
        54,
        48
      ],
      [
        8,
        25,
        14,
        32
      ],
      [
        4,
        33,
        24,
        45
      ]
    ],
    "partitions": [
      [
        "x",
        28,
        14,
        20,
        [
          16,
          17
        ]
      ],
      [
        "x",
        37,
        14,
        20,
        [
          16,
          17
        ]
      ],
      [
        "z",
        31,
        43,
        49,
        [
          45,
          46
        ]
      ],
      [
        "z",
        39,
        43,
        49,
        [
          45,
          46
        ]
      ],
      [
        "z",
        24,
        8,
        14,
        [
          10,
          11
        ]
      ],
      [
        "z",
        33,
        8,
        14,
        [
          10,
          11
        ]
      ],
      [
        "x",
        46,
        40,
        47,
        [
          43,
          44
        ]
      ]
    ],
    "entry": [
      [
        7,
        12
      ],
      [
        7,
        13
      ]
    ],
    "posts": [
      [
        11,
        10
      ],
      [
        24,
        10
      ],
      [
        11,
        20
      ],
      [
        24,
        20
      ],
      [
        41,
        9
      ],
      [
        53,
        9
      ],
      [
        41,
        27
      ],
      [
        53,
        27
      ],
      [
        32,
        43
      ],
      [
        50,
        45
      ],
      [
        8,
        36
      ],
      [
        20,
        41
      ]
    ],
    "ridge": [
      [
        9,
        9,
        26,
        9
      ],
      [
        9,
        22,
        26,
        22
      ],
      [
        39,
        7,
        55,
        7
      ],
      [
        39,
        29,
        55,
        29
      ],
      [
        30,
        41,
        52,
        41
      ],
      [
        6,
        35,
        22,
        35
      ]
    ],
    "fixtures": [
      [
        13,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        22,
        16,
        "bottle-display",
        "pack5:087"
      ],
      [
        43,
        15,
        "bottle-display",
        "pack5:087"
      ],
      [
        50,
        21,
        "preparation-table",
        "pack4:059"
      ],
      [
        33,
        45,
        "stock-crate",
        "pack4:057"
      ],
      [
        49,
        42,
        "bottle-display",
        "pack5:087"
      ],
      [
        12,
        39,
        "consultation-bench",
        "pack4:058"
      ],
      [
        19,
        37,
        "stock-crate",
        "pack4:057"
      ],
      [
        45,
        24,
        "unpowered-alchemy-station",
        "pack5:089"
      ]
    ],
    "decor": [
      [
        17,
        11,
        "unlit-lantern"
      ],
      [
        47,
        11,
        "unlit-lantern"
      ],
      [
        38,
        43,
        "unlit-lantern"
      ],
      [
        15,
        42,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Public potion counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "x1": 27,
          "z0": 8,
          "z1": 23
        },
        "target": [
          18,
          15
        ]
      },
      {
        "name": "Sheltered bottle and alchemy hall",
        "uses": [
          "bottle-display",
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 38,
          "x1": 56,
          "z0": 6,
          "z1": 30
        },
        "target": [
          48,
          18
        ]
      },
      {
        "name": "Western reserve chamber",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "x1": 45,
          "z0": 40,
          "z1": 47
        },
        "target": [
          39,
          44
        ]
      },
      {
        "name": "Eastern reserve display",
        "uses": [
          "bottle-display"
        ],
        "bounds": {
          "x0": 47,
          "x1": 53,
          "z0": 40,
          "z1": 47
        },
        "target": [
          51,
          45
        ]
      },
      {
        "name": "Garden-side consultation room",
        "uses": [
          "consultation"
        ],
        "bounds": {
          "x0": 5,
          "x1": 23,
          "z0": 34,
          "z1": 44
        },
        "target": [
          16,
          40
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired opening"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "east neck"
      ],
      [
        "alchemy-workspace",
        "storage",
        "southern neck"
      ],
      [
        "storage",
        "bottle-display",
        "interior screen"
      ],
      [
        "sales-floor",
        "consultation",
        "southwest neck"
      ]
    ],
    "signature": "Five rooms around a crescent-shaped exterior snow pocket, split rear reserve and offset sheltered consultation annex; unpowered alchemy furniture, no potion effects or recipes.",
    "windows": [
      [
        7,
        17
      ],
      [
        7,
        22
      ],
      [
        12,
        7
      ],
      [
        17,
        7
      ],
      [
        17,
        24
      ],
      [
        22,
        7
      ],
      [
        22,
        24
      ],
      [
        27,
        7
      ],
      [
        27,
        24
      ],
      [
        28,
        12
      ],
      [
        28,
        22
      ],
      [
        32,
        14
      ],
      [
        32,
        20
      ],
      [
        37,
        7
      ],
      [
        37,
        12
      ],
      [
        37,
        22
      ],
      [
        37,
        27
      ],
      [
        42,
        5
      ],
      [
        42,
        31
      ],
      [
        47,
        5
      ],
      [
        52,
        5
      ],
      [
        52,
        31
      ],
      [
        57,
        7
      ],
      [
        57,
        12
      ],
      [
        57,
        17
      ],
      [
        57,
        22
      ],
      [
        57,
        27
      ],
      [
        43,
        32
      ],
      [
        43,
        37
      ],
      [
        49,
        32
      ],
      [
        49,
        37
      ],
      [
        28,
        42
      ],
      [
        28,
        47
      ],
      [
        32,
        39
      ],
      [
        32,
        48
      ],
      [
        37,
        39
      ],
      [
        37,
        48
      ],
      [
        42,
        39
      ],
      [
        42,
        48
      ],
      [
        47,
        48
      ],
      [
        52,
        39
      ],
      [
        52,
        48
      ],
      [
        54,
        42
      ],
      [
        54,
        47
      ],
      [
        8,
        27
      ],
      [
        8,
        32
      ],
      [
        14,
        27
      ],
      [
        14,
        32
      ],
      [
        4,
        37
      ],
      [
        4,
        42
      ],
      [
        7,
        33
      ],
      [
        7,
        45
      ],
      [
        12,
        45
      ],
      [
        17,
        33
      ],
      [
        17,
        45
      ],
      [
        22,
        33
      ],
      [
        22,
        45
      ],
      [
        24,
        37
      ],
      [
        24,
        42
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





export function getBuilderASession24(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
