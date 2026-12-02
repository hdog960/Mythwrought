import {repairRoof} from './session09-roof-repairs.mjs';
// S36 original isolated 2A designs. No runtime registration.
const SPECS=[
  {
    "category": "potion-shop",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Frostvial Lantern Apothecary",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        6,
        4,
        22,
        17
      ],
      [
        23,
        11,
        30,
        16
      ],
      [
        31,
        8,
        40,
        24
      ],
      [
        34,
        25,
        39,
        29
      ],
      [
        23,
        30,
        39,
        37
      ]
    ],
    "partitions": [
      [
        "x",
        22,
        11,
        16,
        [
          13,
          14
        ]
      ],
      [
        "x",
        31,
        11,
        16,
        [
          13,
          14
        ]
      ],
      [
        "z",
        24,
        34,
        39,
        [
          36,
          37
        ]
      ],
      [
        "z",
        30,
        34,
        39,
        [
          36,
          37
        ]
      ]
    ],
    "entry": [
      [
        13,
        4
      ],
      [
        14,
        4
      ]
    ],
    "posts": [
      [
        11,
        9
      ],
      [
        18,
        12
      ],
      [
        26,
        14
      ],
      [
        35,
        12
      ],
      [
        37,
        19
      ],
      [
        30,
        34
      ]
    ],
    "ridge": [
      [
        8,
        6,
        20,
        6
      ],
      [
        8,
        15,
        20,
        15
      ],
      [
        33,
        10,
        38,
        10
      ],
      [
        33,
        22,
        38,
        22
      ],
      [
        25,
        35,
        37,
        35
      ]
    ],
    "fixtures": [
      [
        9,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        9,
        "potion-display",
        "pack5:087"
      ],
      [
        35,
        16,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        26,
        33,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        13,
        "unlit-lantern"
      ],
      [
        20,
        7,
        "unlit-lantern"
      ],
      [
        33,
        18,
        "unlit-lantern"
      ],
      [
        38,
        33,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Winter reception",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 5,
          "x1": 21,
          "z1": 16
        },
        "target": [
          15,
          10
        ]
      },
      {
        "name": "East infusion chamber",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 32,
          "z0": 9,
          "x1": 39,
          "z1": 23
        },
        "target": [
          34,
          15
        ]
      },
      {
        "name": "Sealed southern stock",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 24,
          "z0": 31,
          "x1": 38,
          "z1": 36
        },
        "target": [
          32,
          33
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
        "east double-gated passage"
      ],
      [
        "alchemy-workspace",
        "storage",
        "south sealed passage"
      ]
    ],
    "signature": "Offset winter apothecary with broad reception, slender east connector, long infusion chamber and south-return stock reserve.",
    "windows": [
      [
        6,
        7
      ],
      [
        6,
        12
      ],
      [
        7,
        4
      ],
      [
        11,
        17
      ],
      [
        12,
        4
      ],
      [
        16,
        17
      ],
      [
        17,
        4
      ],
      [
        21,
        17
      ],
      [
        22,
        9
      ],
      [
        23,
        11
      ],
      [
        23,
        16
      ],
      [
        28,
        11
      ],
      [
        28,
        16
      ],
      [
        31,
        17
      ],
      [
        31,
        22
      ],
      [
        32,
        24
      ],
      [
        34,
        8
      ],
      [
        39,
        8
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
        40,
        20
      ],
      [
        34,
        28
      ],
      [
        39,
        28
      ],
      [
        23,
        31
      ],
      [
        23,
        36
      ],
      [
        25,
        30
      ],
      [
        26,
        37
      ],
      [
        30,
        30
      ],
      [
        31,
        37
      ],
      [
        36,
        37
      ],
      [
        39,
        33
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 2,
    "title": "Briaroven Crescent Bakehouse",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        4,
        9,
        14,
        35
      ],
      [
        15,
        9,
        29,
        16
      ],
      [
        30,
        5,
        40,
        22
      ],
      [
        15,
        27,
        27,
        35
      ],
      [
        28,
        29,
        40,
        38
      ]
    ],
    "partitions": [
      [
        "x",
        14,
        9,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        30,
        9,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        14,
        27,
        35,
        [
          30,
          31
        ]
      ],
      [
        "x",
        28,
        29,
        35,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        8,
        9
      ],
      [
        9,
        9
      ]
    ],
    "posts": [
      [
        9,
        15
      ],
      [
        9,
        25
      ],
      [
        21,
        13
      ],
      [
        35,
        10
      ],
      [
        35,
        18
      ],
      [
        20,
        30
      ],
      [
        34,
        34
      ]
    ],
    "ridge": [
      [
        6,
        11,
        12,
        11
      ],
      [
        6,
        33,
        12,
        33
      ],
      [
        17,
        11,
        27,
        11
      ],
      [
        32,
        7,
        38,
        7
      ],
      [
        32,
        20,
        38,
        20
      ],
      [
        17,
        33,
        25,
        33
      ],
      [
        30,
        36,
        38,
        36
      ]
    ],
    "fixtures": [
      [
        7,
        13,
        "service-counter",
        "pack5:086"
      ],
      [
        11,
        20,
        "bread-display",
        "pack5:087"
      ],
      [
        34,
        14,
        "oven",
        "pack5:090"
      ],
      [
        24,
        30,
        "preparation-table",
        "pack4:059"
      ],
      [
        32,
        32,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        7,
        29,
        "unlit-lantern"
      ],
      [
        12,
        22,
        "unlit-lantern"
      ],
      [
        37,
        10,
        "unlit-lantern"
      ],
      [
        38,
        35,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Crescent customer hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 10,
          "x1": 13,
          "z1": 34
        },
        "target": [
          9,
          20
        ]
      },
      {
        "name": "Sunlit oven wing",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 31,
          "z0": 6,
          "x1": 39,
          "z1": 21
        },
        "target": [
          36,
          15
        ]
      },
      {
        "name": "South kneading wing",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 15,
          "z0": 28,
          "x1": 26,
          "z1": 34
        },
        "target": [
          21,
          32
        ]
      },
      {
        "name": "Rear flour store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "z0": 30,
          "x1": 39,
          "z1": 37
        },
        "target": [
          35,
          32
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
        "oven",
        "north east passage"
      ],
      [
        "sales-floor",
        "food-preparation",
        "southern doorway"
      ],
      [
        "food-preparation",
        "storage",
        "east stock doorway"
      ]
    ],
    "signature": "A crescent around an open eastern court, with separate oven and kneading wings fed from a long west customer hall.",
    "windows": [
      [
        4,
        13
      ],
      [
        4,
        18
      ],
      [
        4,
        23
      ],
      [
        4,
        28
      ],
      [
        4,
        33
      ],
      [
        5,
        35
      ],
      [
        7,
        9
      ],
      [
        10,
        35
      ],
      [
        12,
        9
      ],
      [
        14,
        18
      ],
      [
        14,
        23
      ],
      [
        17,
        9
      ],
      [
        18,
        16
      ],
      [
        22,
        9
      ],
      [
        23,
        16
      ],
      [
        27,
        9
      ],
      [
        28,
        16
      ],
      [
        30,
        20
      ],
      [
        31,
        22
      ],
      [
        35,
        5
      ],
      [
        36,
        22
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
        40,
        20
      ],
      [
        15,
        35
      ],
      [
        16,
        27
      ],
      [
        20,
        35
      ],
      [
        21,
        27
      ],
      [
        25,
        35
      ],
      [
        26,
        27
      ],
      [
        28,
        36
      ],
      [
        29,
        38
      ],
      [
        32,
        29
      ],
      [
        34,
        38
      ],
      [
        37,
        29
      ],
      [
        39,
        38
      ],
      [
        40,
        30
      ],
      [
        40,
        35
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
export function getBuilderASession36(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
