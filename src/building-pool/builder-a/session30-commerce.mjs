import {repairRoof} from './session09-roof-repairs.mjs';
// S30 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Starfrost Cross-Lantern Arcanery",
    "extents": {
      "x": 42,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        12,
        5,
        27,
        27
      ],
      [
        4,
        13,
        11,
        24
      ],
      [
        28,
        16,
        36,
        24
      ],
      [
        17,
        28,
        24,
        34
      ]
    ],
    "partitions": [
      [
        "x",
        12,
        13,
        24,
        [
          17,
          18
        ]
      ],
      [
        "x",
        27,
        16,
        24,
        [
          19,
          20
        ]
      ],
      [
        "z",
        28,
        17,
        24,
        [
          20,
          21
        ]
      ]
    ],
    "entry": [
      [
        19,
        5
      ],
      [
        20,
        5
      ]
    ],
    "posts": [
      [
        16,
        10
      ],
      [
        23,
        13
      ],
      [
        16,
        23
      ],
      [
        23,
        24
      ],
      [
        8,
        21
      ],
      [
        32,
        22
      ],
      [
        19,
        31
      ]
    ],
    "ridge": [
      [
        14,
        7,
        25,
        7
      ],
      [
        14,
        25,
        25,
        25
      ],
      [
        6,
        15,
        10,
        15
      ],
      [
        30,
        18,
        34,
        18
      ],
      [
        19,
        33,
        22,
        33
      ]
    ],
    "fixtures": [
      [
        15,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        24,
        8,
        "magic-display",
        "pack5:087"
      ],
      [
        7,
        16,
        "stock-crate",
        "pack4:057"
      ],
      [
        32,
        18,
        "consultation-table",
        "pack4:059"
      ],
      [
        22,
        31,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        9,
        "unlit-lantern"
      ],
      [
        25,
        21,
        "unlit-lantern"
      ],
      [
        6,
        22,
        "unlit-lantern"
      ],
      [
        34,
        21,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North star-lit sales hall",
        "uses": [
          "sales-floor",
          "service-counter",
          "magic-display",
          "arcane-display"
        ],
        "bounds": {
          "x0": 13,
          "z0": 6,
          "x1": 26,
          "z1": 26
        },
        "target": [
          20,
          15
        ]
      },
      {
        "name": "West sealed stock",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 5,
          "z0": 14,
          "x1": 11,
          "z1": 23
        },
        "target": [
          9,
          19
        ]
      },
      {
        "name": "East reading alcove",
        "uses": [
          "consultation"
        ],
        "bounds": {
          "x0": 28,
          "z0": 17,
          "x1": 35,
          "z1": 23
        },
        "target": [
          31,
          21
        ]
      },
      {
        "name": "South quiet reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 18,
          "z0": 29,
          "x1": 23,
          "z1": 33
        },
        "target": [
          21,
          30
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
        "storage",
        "west and south gated arms"
      ],
      [
        "sales-floor",
        "consultation",
        "east gated arm"
      ]
    ],
    "signature": "Cross-plan winter arcanery with an off-center reading arm, shallow south reserve and long central lantern hall.",
    "windows": [
      [
        12,
        8
      ],
      [
        13,
        27
      ],
      [
        15,
        5
      ],
      [
        25,
        5
      ],
      [
        27,
        8
      ],
      [
        27,
        13
      ],
      [
        4,
        16
      ],
      [
        4,
        21
      ],
      [
        6,
        24
      ],
      [
        7,
        13
      ],
      [
        11,
        24
      ],
      [
        29,
        16
      ],
      [
        31,
        24
      ],
      [
        34,
        16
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
        17,
        28
      ],
      [
        17,
        33
      ],
      [
        21,
        34
      ],
      [
        24,
        31
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "temperate",
    "size": "small",
    "variation": 1,
    "title": "Meadowstill Crooked Copper Apothecary",
    "extents": {
      "x": 42,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        5,
        5,
        19,
        15
      ],
      [
        10,
        16,
        19,
        28
      ],
      [
        20,
        23,
        35,
        34
      ],
      [
        25,
        16,
        35,
        22
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        10,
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
        28,
        [
          25,
          26
        ]
      ],
      [
        "z",
        23,
        25,
        35,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      [
        10,
        5
      ],
      [
        11,
        5
      ]
    ],
    "posts": [
      [
        8,
        10
      ],
      [
        16,
        11
      ],
      [
        14,
        21
      ],
      [
        24,
        30
      ],
      [
        31,
        29
      ],
      [
        30,
        19
      ]
    ],
    "ridge": [
      [
        7,
        7,
        17,
        7
      ],
      [
        12,
        18,
        17,
        18
      ],
      [
        22,
        32,
        33,
        32
      ],
      [
        27,
        18,
        33,
        18
      ]
    ],
    "fixtures": [
      [
        8,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        15,
        8,
        "potion-display",
        "pack5:087"
      ],
      [
        12,
        23,
        "stock-crate",
        "pack4:057"
      ],
      [
        27,
        27,
        "preparation-table",
        "pack4:059"
      ],
      [
        33,
        30,
        "stock-crate",
        "pack4:057"
      ],
      [
        33,
        18,
        "unlit-brewing-station",
        "pack5:089"
      ]
    ],
    "decor": [
      [
        7,
        13,
        "unlit-lantern"
      ],
      [
        17,
        19,
        "unlit-lantern"
      ],
      [
        22,
        25,
        "unlit-lantern"
      ],
      [
        27,
        20,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North meadow sales room",
        "uses": [
          "sales-floor",
          "service-counter",
          "potion-display"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 18,
          "z1": 14
        },
        "target": [
          12,
          11
        ]
      },
      {
        "name": "Bent dry ingredient corridor",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 11,
          "z0": 16,
          "x1": 18,
          "z1": 27
        },
        "target": [
          15,
          23
        ]
      },
      {
        "name": "South copper preparation hall",
        "uses": [
          "food-preparation",
          "storage"
        ],
        "bounds": {
          "x0": 20,
          "z0": 24,
          "x1": 34,
          "z1": 33
        },
        "target": [
          28,
          29
        ]
      },
      {
        "name": "East brewing alcove",
        "uses": [
          "brewing",
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 26,
          "z0": 17,
          "x1": 34,
          "z1": 22
        },
        "target": [
          29,
          21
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
        "storage",
        "south gate"
      ],
      [
        "storage",
        "food-preparation",
        "east elbow gate"
      ],
      [
        "food-preparation",
        "brewing",
        "north alcove gate"
      ]
    ],
    "signature": "Bent stepped apothecary with narrow ingredient spine, broad southern preparation hall and north-facing brewing alcove.",
    "windows": [
      [
        5,
        5
      ],
      [
        5,
        10
      ],
      [
        5,
        15
      ],
      [
        15,
        5
      ],
      [
        19,
        6
      ],
      [
        19,
        11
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
        28
      ],
      [
        17,
        28
      ],
      [
        19,
        16
      ],
      [
        19,
        21
      ],
      [
        20,
        30
      ],
      [
        21,
        34
      ],
      [
        22,
        23
      ],
      [
        26,
        34
      ],
      [
        31,
        34
      ],
      [
        35,
        25
      ],
      [
        35,
        30
      ],
      [
        25,
        20
      ],
      [
        29,
        16
      ],
      [
        34,
        16
      ],
      [
        35,
        20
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
export function getBuilderASession30(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
