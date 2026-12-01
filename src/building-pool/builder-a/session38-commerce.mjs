import {repairRoof} from './session09-roof-repairs.mjs';
// S38 isolated original coordinate plans.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 5,
    "title": "Glimmerbranch Lantern Exchange",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        8,
        7,
        28,
        25
      ],
      [
        18,
        26,
        28,
        39
      ],
      [
        29,
        30,
        53,
        44
      ],
      [
        39,
        15,
        53,
        29
      ],
      [
        46,
        45,
        62,
        55
      ]
    ],
    "partitions": [
      [
        "z",
        25,
        18,
        28,
        [
          22,
          23
        ]
      ],
      [
        "x",
        28,
        30,
        39,
        [
          34,
          35
        ]
      ],
      [
        "z",
        30,
        39,
        53,
        [
          45,
          46
        ]
      ],
      [
        "z",
        44,
        46,
        53,
        [
          49,
          50
        ]
      ]
    ],
    "entry": [
      [
        17,
        7
      ],
      [
        18,
        7
      ]
    ],
    "posts": [
      [
        12,
        11
      ],
      [
        23,
        12
      ],
      [
        13,
        19
      ],
      [
        24,
        21
      ],
      [
        21,
        30
      ],
      [
        25,
        36
      ],
      [
        33,
        34
      ],
      [
        43,
        35
      ],
      [
        49,
        40
      ],
      [
        42,
        20
      ],
      [
        49,
        24
      ],
      [
        50,
        49
      ],
      [
        58,
        51
      ]
    ],
    "ridge": [
      [
        10,
        9,
        26,
        9
      ],
      [
        10,
        23,
        26,
        23
      ],
      [
        20,
        28,
        26,
        28
      ],
      [
        31,
        32,
        51,
        32
      ],
      [
        41,
        17,
        51,
        17
      ],
      [
        48,
        53,
        60,
        53
      ]
    ],
    "fixtures": [
      [
        11,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        24,
        16,
        "display-shelf",
        "pack5:087"
      ],
      [
        45,
        22,
        "arcane-display",
        "pack5:088"
      ],
      [
        34,
        40,
        "reading-bench",
        "pack4:059"
      ],
      [
        55,
        49,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        10,
        21,
        "unlit-lantern"
      ],
      [
        26,
        10,
        "unlit-lantern"
      ],
      [
        20,
        36,
        "unlit-lantern"
      ],
      [
        40,
        42,
        "unlit-lantern"
      ],
      [
        51,
        19,
        "unlit-lantern"
      ],
      [
        60,
        52,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Canopy sales court",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 9,
          "z0": 8,
          "x1": 27,
          "z1": 24
        },
        "target": [
          18,
          16
        ]
      },
      {
        "name": "Lantern circulation gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 19,
          "z0": 27,
          "x1": 27,
          "z1": 38
        },
        "target": [
          23,
          33
        ]
      },
      {
        "name": "North arcane display chamber",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 40,
          "z0": 16,
          "x1": 52,
          "z1": 29
        },
        "target": [
          46,
          25
        ]
      },
      {
        "name": "Rear reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 47,
          "z0": 46,
          "x1": 61,
          "z1": 54
        },
        "target": [
          54,
          51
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
        "display-shelves",
        "south gallery"
      ],
      [
        "display-shelves",
        "arcane-display",
        "east bend and north passage"
      ],
      [
        "arcane-display",
        "storage",
        "south reserve passage"
      ]
    ],
    "signature": "A staggered branch-shaped gallery links a northwest sales hall to a raised-looking north arcane chamber and detached-looking southeast reserve through a continuous covered spine.",
    "windows": [
      [
        8,
        9
      ],
      [
        8,
        14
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
        7
      ],
      [
        10,
        25
      ],
      [
        14,
        7
      ],
      [
        15,
        25
      ],
      [
        19,
        7
      ],
      [
        24,
        7
      ],
      [
        28,
        9
      ],
      [
        28,
        14
      ],
      [
        28,
        19
      ],
      [
        28,
        24
      ],
      [
        18,
        29
      ],
      [
        18,
        34
      ],
      [
        23,
        39
      ],
      [
        28,
        29
      ],
      [
        29,
        42
      ],
      [
        30,
        30
      ],
      [
        33,
        44
      ],
      [
        35,
        30
      ],
      [
        38,
        44
      ],
      [
        43,
        44
      ],
      [
        53,
        34
      ],
      [
        53,
        39
      ],
      [
        39,
        17
      ],
      [
        39,
        22
      ],
      [
        39,
        27
      ],
      [
        40,
        15
      ],
      [
        45,
        15
      ],
      [
        50,
        15
      ],
      [
        53,
        19
      ],
      [
        53,
        24
      ],
      [
        53,
        29
      ],
      [
        46,
        48
      ],
      [
        46,
        53
      ],
      [
        50,
        55
      ],
      [
        55,
        45
      ],
      [
        55,
        55
      ],
      [
        60,
        45
      ],
      [
        60,
        55
      ],
      [
        62,
        46
      ],
      [
        62,
        51
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 2,
    "title": "Mossglass Crescent Apothecary",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        8,
        6,
        30,
        15
      ],
      [
        8,
        16,
        19,
        29
      ],
      [
        20,
        23,
        35,
        34
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        8,
        19,
        [
          13,
          14
        ]
      ],
      [
        "x",
        19,
        23,
        29,
        [
          25,
          26
        ]
      ],
      [
        "z",
        29,
        21,
        35,
        [
          28,
          29
        ]
      ]
    ],
    "entry": [
      [
        17,
        6
      ],
      [
        18,
        6
      ]
    ],
    "posts": [
      [
        12,
        10
      ],
      [
        25,
        10
      ],
      [
        12,
        21
      ],
      [
        16,
        26
      ],
      [
        24,
        26
      ],
      [
        32,
        31
      ]
    ],
    "ridge": [
      [
        10,
        8,
        28,
        8
      ],
      [
        10,
        18,
        10,
        27
      ],
      [
        22,
        32,
        33,
        32
      ]
    ],
    "fixtures": [
      [
        12,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        27,
        11,
        "vial-display",
        "pack5:087"
      ],
      [
        11,
        24,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        30,
        32,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        10,
        13,
        "unlit-lantern"
      ],
      [
        28,
        13,
        "unlit-lantern"
      ],
      [
        17,
        20,
        "unlit-lantern"
      ],
      [
        33,
        25,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Crescent customer gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 9,
          "z0": 7,
          "x1": 29,
          "z1": 14
        },
        "target": [
          19,
          11
        ]
      },
      {
        "name": "West alchemy recess",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 9,
          "z0": 16,
          "x1": 18,
          "z1": 28
        },
        "target": [
          14,
          23
        ]
      },
      {
        "name": "South reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 21,
          "z0": 30,
          "x1": 34,
          "z1": 33
        },
        "target": [
          26,
          32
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
        "south double opening"
      ],
      [
        "alchemy-workspace",
        "storage",
        "east and south double openings"
      ]
    ],
    "signature": "A shallow north sales bar turns down a western alchemy recess before opening into a southeast reserve; an open northeastern notch separates the wings.",
    "windows": [
      [
        8,
        9
      ],
      [
        8,
        14
      ],
      [
        12,
        6
      ],
      [
        20,
        15
      ],
      [
        22,
        6
      ],
      [
        25,
        15
      ],
      [
        27,
        6
      ],
      [
        30,
        10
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
        13,
        29
      ],
      [
        18,
        29
      ],
      [
        19,
        17
      ],
      [
        19,
        22
      ],
      [
        20,
        30
      ],
      [
        21,
        23
      ],
      [
        23,
        34
      ],
      [
        26,
        23
      ],
      [
        28,
        34
      ],
      [
        31,
        23
      ],
      [
        33,
        34
      ],
      [
        35,
        25
      ],
      [
        35,
        30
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
export function getBuilderASession38(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
