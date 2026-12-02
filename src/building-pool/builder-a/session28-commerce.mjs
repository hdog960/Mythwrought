import {repairRoof} from './session09-roof-repairs.mjs';
// S28 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "bank",
    "biome": "snow",
    "size": "medium",
    "variation": 2,
    "title": "Silverdrift Twin-Vault Exchange",
    "extents": {
      "x": 61,
      "y": 10,
      "z": 52
    },
    "parts": [
      [
        5,
        5,
        25,
        24
      ],
      [
        26,
        13,
        35,
        19
      ],
      [
        36,
        5,
        52,
        27
      ],
      [
        42,
        28,
        48,
        35
      ],
      [
        30,
        36,
        55,
        46
      ],
      [
        17,
        36,
        29,
        41
      ],
      [
        7,
        29,
        16,
        45
      ],
      [
        10,
        25,
        15,
        28
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "x",
        36,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "z",
        27,
        42,
        48,
        [
          44,
          45
        ]
      ],
      [
        "z",
        36,
        42,
        48,
        [
          44,
          45
        ]
      ],
      [
        "x",
        30,
        36,
        41,
        [
          38,
          39
        ]
      ],
      [
        "x",
        16,
        36,
        41,
        [
          38,
          39
        ]
      ],
      [
        "z",
        24,
        10,
        15,
        [
          12,
          13
        ]
      ],
      [
        "z",
        29,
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
        14,
        5
      ],
      [
        15,
        5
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
        10,
        20
      ],
      [
        21,
        20
      ],
      [
        40,
        10
      ],
      [
        48,
        22
      ],
      [
        45,
        31
      ],
      [
        35,
        40
      ],
      [
        51,
        42
      ],
      [
        11,
        33
      ],
      [
        11,
        43
      ]
    ],
    "ridge": [
      [
        7,
        7,
        23,
        7
      ],
      [
        7,
        22,
        23,
        22
      ],
      [
        38,
        7,
        50,
        7
      ],
      [
        38,
        25,
        50,
        25
      ],
      [
        32,
        38,
        53,
        38
      ],
      [
        32,
        44,
        53,
        44
      ],
      [
        9,
        31,
        14,
        31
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
        20,
        15,
        "ledger-display",
        "pack5:087"
      ],
      [
        42,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        49,
        10,
        "ledger-crate",
        "pack4:057"
      ],
      [
        35,
        43,
        "vault-crate",
        "pack4:057"
      ],
      [
        49,
        39,
        "vault-crate",
        "pack4:057"
      ],
      [
        11,
        37,
        "ledger-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        8,
        15,
        "unlit-lantern"
      ],
      [
        22,
        17,
        "unlit-lantern"
      ],
      [
        39,
        20,
        "unlit-lantern"
      ],
      [
        48,
        15,
        "unlit-lantern"
      ],
      [
        33,
        41,
        "unlit-lantern"
      ],
      [
        52,
        40,
        "unlit-lantern"
      ],
      [
        13,
        41,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Public counting hall",
        "uses": [
          "public-hall",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 24,
          "z1": 23
        },
        "target": [
          16,
          14
        ]
      },
      {
        "name": "East records office",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 37,
          "z0": 6,
          "x1": 51,
          "z1": 26
        },
        "target": [
          45,
          17
        ]
      },
      {
        "name": "Long southern reserve vault",
        "uses": [
          "vault",
          "reserve-storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 37,
          "x1": 54,
          "z1": 45
        },
        "target": [
          43,
          41
        ]
      },
      {
        "name": "West private ledger room",
        "uses": [
          "ledger-office"
        ],
        "bounds": {
          "x0": 8,
          "z0": 30,
          "x1": 15,
          "z1": 44
        },
        "target": [
          12,
          39
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-hall",
        "north paired entrance"
      ],
      [
        "public-hall",
        "administrative-office",
        "east protected neck"
      ],
      [
        "administrative-office",
        "vault",
        "south controlled passage"
      ],
      [
        "vault",
        "ledger-office",
        "west covered link"
      ],
      [
        "public-hall",
        "ledger-office",
        "southwest alternate passage"
      ]
    ],
    "signature": "Looped winter exchange around a broad open snow court, eastern administration and long rear vault with alternate private ledger access.",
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
        5,
        20
      ],
      [
        7,
        24
      ],
      [
        10,
        5
      ],
      [
        17,
        24
      ],
      [
        20,
        5
      ],
      [
        22,
        24
      ],
      [
        25,
        10
      ],
      [
        25,
        20
      ],
      [
        27,
        19
      ],
      [
        29,
        13
      ],
      [
        32,
        19
      ],
      [
        34,
        13
      ],
      [
        36,
        7
      ],
      [
        36,
        12
      ],
      [
        36,
        22
      ],
      [
        40,
        5
      ],
      [
        41,
        27
      ],
      [
        45,
        5
      ],
      [
        50,
        5
      ],
      [
        51,
        27
      ],
      [
        52,
        9
      ],
      [
        52,
        14
      ],
      [
        52,
        19
      ],
      [
        52,
        24
      ],
      [
        42,
        29
      ],
      [
        42,
        34
      ],
      [
        48,
        31
      ],
      [
        30,
        45
      ],
      [
        33,
        36
      ],
      [
        33,
        46
      ],
      [
        38,
        36
      ],
      [
        38,
        46
      ],
      [
        43,
        46
      ],
      [
        48,
        46
      ],
      [
        53,
        36
      ],
      [
        53,
        46
      ],
      [
        55,
        40
      ],
      [
        55,
        45
      ],
      [
        18,
        36
      ],
      [
        18,
        41
      ],
      [
        23,
        36
      ],
      [
        23,
        41
      ],
      [
        28,
        36
      ],
      [
        28,
        41
      ],
      [
        7,
        34
      ],
      [
        7,
        39
      ],
      [
        7,
        44
      ],
      [
        10,
        45
      ],
      [
        15,
        45
      ],
      [
        16,
        32
      ],
      [
        16,
        42
      ],
      [
        10,
        25
      ],
      [
        15,
        25
      ]
    ]
  },
  {
    "category": "magic-shop",
    "biome": "desert",
    "size": "small",
    "variation": 4,
    "title": "Duneglyph Crescent Curio House",
    "extents": {
      "x": 43,
      "y": 10,
      "z": 38
    },
    "parts": [
      [
        5,
        5,
        20,
        20
      ],
      [
        21,
        9,
        27,
        15
      ],
      [
        28,
        4,
        36,
        23
      ],
      [
        22,
        24,
        36,
        31
      ],
      [
        12,
        25,
        21,
        29
      ],
      [
        5,
        25,
        11,
        33
      ]
    ],
    "partitions": [
      [
        "x",
        20,
        9,
        15,
        [
          11,
          12
        ]
      ],
      [
        "x",
        28,
        9,
        15,
        [
          11,
          12
        ]
      ],
      [
        "z",
        23,
        28,
        36,
        [
          30,
          31
        ]
      ],
      [
        "x",
        22,
        25,
        29,
        [
          26,
          27
        ]
      ],
      [
        "x",
        11,
        25,
        29,
        [
          26,
          27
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
        9,
        9
      ],
      [
        16,
        16
      ],
      [
        31,
        9
      ],
      [
        32,
        19
      ],
      [
        28,
        27
      ],
      [
        8,
        31
      ]
    ],
    "ridge": [
      [
        7,
        7,
        18,
        7
      ],
      [
        7,
        18,
        18,
        18
      ],
      [
        30,
        6,
        34,
        6
      ],
      [
        30,
        21,
        34,
        21
      ],
      [
        24,
        26,
        34,
        26
      ],
      [
        7,
        31,
        9,
        31
      ]
    ],
    "fixtures": [
      [
        8,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        16,
        10,
        "curio-display",
        "pack5:087"
      ],
      [
        31,
        14,
        "arcane-display",
        "pack5:087"
      ],
      [
        26,
        28,
        "preparation-table",
        "pack4:059"
      ],
      [
        8,
        27,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        13,
        8,
        "unlit-lantern"
      ],
      [
        8,
        17,
        "unlit-lantern"
      ],
      [
        34,
        17,
        "unlit-lantern"
      ],
      [
        32,
        29,
        "unlit-lantern"
      ],
      [
        9,
        30,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Shaded public curio hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 19,
          "z1": 19
        },
        "target": [
          12,
          13
        ]
      },
      {
        "name": "Tall eastern arcane gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 29,
          "z0": 5,
          "x1": 35,
          "z1": 22
        },
        "target": [
          33,
          13
        ]
      },
      {
        "name": "Rear preparation gallery",
        "uses": [
          "preparation"
        ],
        "bounds": {
          "x0": 23,
          "z0": 25,
          "x1": 35,
          "z1": 30
        },
        "target": [
          29,
          28
        ]
      },
      {
        "name": "Western stock alcove",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 6,
          "z0": 26,
          "x1": 10,
          "z1": 32
        },
        "target": [
          9,
          28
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
        "arcane-display",
        "east covered connector"
      ],
      [
        "arcane-display",
        "preparation",
        "southern opening"
      ],
      [
        "preparation",
        "storage",
        "west narrow connector"
      ]
    ],
    "signature": "Bent crescent shop with staggered gallery and west stock alcove surrounding an open desert pocket.",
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
        10,
        20
      ],
      [
        15,
        5
      ],
      [
        15,
        20
      ],
      [
        22,
        9
      ],
      [
        25,
        15
      ],
      [
        27,
        9
      ],
      [
        28,
        6
      ],
      [
        28,
        16
      ],
      [
        28,
        21
      ],
      [
        32,
        4
      ],
      [
        36,
        7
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
        23,
        31
      ],
      [
        27,
        24
      ],
      [
        28,
        31
      ],
      [
        33,
        31
      ],
      [
        36,
        27
      ],
      [
        12,
        29
      ],
      [
        15,
        25
      ],
      [
        17,
        29
      ],
      [
        20,
        25
      ],
      [
        5,
        30
      ],
      [
        9,
        33
      ],
      [
        10,
        25
      ],
      [
        11,
        32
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





export function getBuilderASession28(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
