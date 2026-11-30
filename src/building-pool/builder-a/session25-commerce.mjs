import {repairRoof} from './session09-roof-repairs.mjs';
// S25 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "bank",
    "biome": "temperate",
    "size": "small",
    "variation": 1,
    "title": "Alderlock Ternary Counting House",
    "extents": {
      "x": 40,
      "y": 10,
      "z": 34
    },
    "parts": [
      [
        5,
        5,
        23,
        16
      ],
      [
        12,
        17,
        18,
        21
      ],
      [
        9,
        22,
        21,
        29
      ],
      [
        24,
        8,
        30,
        13
      ],
      [
        31,
        5,
        35,
        17
      ]
    ],
    "partitions": [
      [
        "z",
        16,
        12,
        18,
        [
          14,
          15
        ]
      ],
      [
        "z",
        22,
        12,
        18,
        [
          14,
          15
        ]
      ],
      [
        "x",
        23,
        8,
        13,
        [
          10,
          11
        ]
      ],
      [
        "x",
        31,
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
        12,
        5
      ],
      [
        13,
        5
      ]
    ],
    "posts": [
      [
        8,
        8
      ],
      [
        20,
        13
      ],
      [
        16,
        24
      ],
      [
        11,
        27
      ],
      [
        33,
        14
      ]
    ],
    "ridge": [
      [
        7,
        7,
        21,
        7
      ],
      [
        11,
        24,
        19,
        24
      ],
      [
        32,
        7,
        34,
        7
      ]
    ],
    "fixtures": [
      [
        10,
        11,
        "public-counter",
        "pack5:086"
      ],
      [
        18,
        10,
        "ledger-display",
        "pack5:087"
      ],
      [
        12,
        26,
        "static-vault-chest",
        "pack4:057"
      ],
      [
        19,
        26,
        "static-vault-chest",
        "pack4:057"
      ],
      [
        33,
        8,
        "administrative-desk",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        7,
        13,
        "unlit-lantern"
      ],
      [
        20,
        8,
        "unlit-lantern"
      ],
      [
        17,
        27,
        "unlit-lantern"
      ],
      [
        33,
        15,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Ternary public counting hall",
        "uses": [
          "public-hall"
        ],
        "bounds": {
          "x0": 6,
          "x1": 22,
          "z0": 6,
          "z1": 15
        },
        "target": [
          14,
          12
        ]
      },
      {
        "name": "Windowless rear vault",
        "uses": [
          "vault"
        ],
        "bounds": {
          "x0": 10,
          "x1": 20,
          "z0": 23,
          "z1": 28
        },
        "target": [
          15,
          26
        ]
      },
      {
        "name": "Separated east administrative office",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 32,
          "x1": 34,
          "z0": 6,
          "z1": 16
        },
        "target": [
          33,
          10
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-hall",
        "north paired opening"
      ],
      [
        "public-hall",
        "vault",
        "two gated rear neck openings"
      ],
      [
        "public-hall",
        "administrative-office",
        "two gated east neck openings"
      ]
    ],
    "signature": "Asymmetric counting hall with separate windowless rear vault and narrow offset east office connected by two gated necks; static decorative vault, no inventory or monetary runtime.",
    "windows": [
      [
        5,
        10
      ],
      [
        5,
        15
      ],
      [
        8,
        16
      ],
      [
        10,
        5
      ],
      [
        15,
        5
      ],
      [
        20,
        5
      ],
      [
        23,
        6
      ],
      [
        12,
        19
      ],
      [
        18,
        21
      ],
      [
        24,
        8
      ],
      [
        24,
        13
      ],
      [
        29,
        8
      ],
      [
        29,
        13
      ],
      [
        31,
        7
      ],
      [
        35,
        10
      ],
      [
        35,
        15
      ]
    ]
  },
  {
    "category": "magic-shop",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 2,
    "title": "Mossglyph Fourfold Curio House",
    "extents": {
      "x": 41,
      "y": 10,
      "z": 37
    },
    "parts": [
      [
        7,
        10,
        22,
        22
      ],
      [
        12,
        8,
        17,
        9
      ],
      [
        5,
        2,
        24,
        7
      ],
      [
        23,
        15,
        29,
        20
      ],
      [
        30,
        11,
        36,
        26
      ],
      [
        10,
        23,
        15,
        27
      ],
      [
        4,
        28,
        20,
        33
      ]
    ],
    "partitions": [
      [
        "z",
        7,
        12,
        17,
        [
          14,
          15
        ]
      ],
      [
        "z",
        10,
        12,
        17,
        [
          14,
          15
        ]
      ],
      [
        "x",
        22,
        15,
        20,
        [
          17,
          18
        ]
      ],
      [
        "x",
        30,
        15,
        20,
        [
          17,
          18
        ]
      ],
      [
        "z",
        22,
        10,
        15,
        [
          12,
          13
        ]
      ],
      [
        "z",
        28,
        10,
        15,
        [
          12,
          13
        ]
      ]
    ],
    "entry": [
      [
        7,
        15
      ],
      [
        7,
        16
      ]
    ],
    "posts": [
      [
        10,
        12
      ],
      [
        19,
        19
      ],
      [
        9,
        4
      ],
      [
        20,
        4
      ],
      [
        33,
        13
      ],
      [
        33,
        23
      ],
      [
        7,
        30
      ],
      [
        17,
        31
      ]
    ],
    "ridge": [
      [
        9,
        12,
        20,
        12
      ],
      [
        7,
        4,
        22,
        4
      ],
      [
        32,
        13,
        34,
        13
      ],
      [
        32,
        24,
        34,
        24
      ],
      [
        6,
        30,
        18,
        30
      ]
    ],
    "fixtures": [
      [
        12,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        16,
        "curio-display",
        "pack5:087"
      ],
      [
        12,
        4,
        "arcane-display",
        "pack5:087"
      ],
      [
        18,
        5,
        "arcane-display",
        "pack5:087"
      ],
      [
        33,
        18,
        "arcane-display",
        "pack5:087"
      ],
      [
        7,
        31,
        "stock-crate",
        "pack4:057"
      ],
      [
        18,
        29,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        9,
        18,
        "unlit-lantern"
      ],
      [
        15,
        5,
        "unlit-lantern"
      ],
      [
        34,
        21,
        "unlit-lantern"
      ],
      [
        12,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Central curio sales chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "x1": 21,
          "z0": 11,
          "z1": 21
        },
        "target": [
          15,
          18
        ]
      },
      {
        "name": "North spellwork display gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 6,
          "x1": 23,
          "z0": 3,
          "z1": 6
        },
        "target": [
          15,
          4
        ]
      },
      {
        "name": "Eastern isolated curio alcove",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 31,
          "x1": 35,
          "z0": 12,
          "z1": 25
        },
        "target": [
          32,
          19
        ]
      },
      {
        "name": "Southern stock wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 5,
          "x1": 19,
          "z0": 29,
          "z1": 32
        },
        "target": [
          13,
          30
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
        "arcane-display",
        "north and east gated necks"
      ],
      [
        "sales-floor",
        "storage",
        "south gated neck"
      ]
    ],
    "signature": "Four differently proportioned branches on staggered north, east and south axes, linked by separate gate pairs; purely static arcane displays without spell runtime.",
    "windows": [
      [
        7,
        14
      ],
      [
        7,
        19
      ],
      [
        10,
        10
      ],
      [
        16,
        22
      ],
      [
        20,
        10
      ],
      [
        21,
        22
      ],
      [
        22,
        14
      ],
      [
        12,
        9
      ],
      [
        17,
        9
      ],
      [
        5,
        5
      ],
      [
        6,
        2
      ],
      [
        6,
        7
      ],
      [
        11,
        2
      ],
      [
        11,
        7
      ],
      [
        16,
        2
      ],
      [
        21,
        2
      ],
      [
        21,
        7
      ],
      [
        24,
        3
      ],
      [
        25,
        15
      ],
      [
        25,
        20
      ],
      [
        30,
        25
      ],
      [
        33,
        11
      ],
      [
        33,
        26
      ],
      [
        36,
        12
      ],
      [
        36,
        17
      ],
      [
        36,
        22
      ],
      [
        10,
        25
      ],
      [
        15,
        25
      ],
      [
        9,
        28
      ],
      [
        9,
        33
      ],
      [
        14,
        33
      ],
      [
        19,
        28
      ],
      [
        19,
        33
      ],
      [
        20,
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





export function getBuilderASession25(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
