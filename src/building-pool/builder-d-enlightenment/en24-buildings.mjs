// EN24 isolated original Roadmap 2A bank and snow supply lodge.
const SPECS=[
  {
    "category": "bank",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Dunegilt Twin-Vault Ledger Hall",
    "extents": {
      "x": 64,
      "y": 10,
      "z": 55
    },
    "parts": [
      [
        5,
        5,
        43,
        19
      ],
      [
        5,
        19,
        17,
        40
      ],
      [
        31,
        19,
        43,
        32
      ],
      [
        43,
        23,
        55,
        32
      ],
      [
        31,
        32,
        55,
        42
      ],
      [
        17,
        35,
        31,
        40
      ]
    ],
    "partitions": [
      [
        "z",
        19,
        5,
        17,
        [
          10,
          11
        ]
      ],
      [
        "z",
        19,
        31,
        43,
        [
          36,
          37
        ]
      ],
      [
        "x",
        43,
        23,
        32,
        [
          27,
          28
        ]
      ],
      [
        "z",
        32,
        31,
        43,
        [
          36,
          37
        ]
      ],
      [
        "x",
        17,
        35,
        40,
        [
          37,
          38
        ]
      ],
      [
        "x",
        31,
        35,
        40,
        [
          37,
          38
        ]
      ]
    ],
    "entry": [
      [
        23,
        5
      ],
      [
        24,
        5
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        20,
        12
      ],
      [
        33,
        12
      ],
      [
        39,
        16
      ],
      [
        9,
        25
      ],
      [
        13,
        35
      ],
      [
        35,
        23
      ],
      [
        40,
        28
      ],
      [
        48,
        26
      ],
      [
        35,
        37
      ],
      [
        49,
        37
      ],
      [
        22,
        37
      ],
      [
        27,
        38
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        41,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        7,
        17,
        "ledger-table",
        "pack4:059"
      ],
      [
        40,
        17,
        "ledger-table",
        "pack4:059"
      ],
      [
        7,
        22,
        "secure-storage",
        "pack4:057"
      ],
      [
        15,
        38,
        "secure-storage",
        "pack4:057"
      ],
      [
        33,
        21,
        "ledger-table",
        "pack4:059"
      ],
      [
        53,
        25,
        "secure-storage",
        "pack4:057"
      ],
      [
        33,
        34,
        "secure-storage",
        "pack4:057"
      ],
      [
        53,
        40,
        "secure-storage",
        "pack4:057"
      ],
      [
        19,
        39,
        "archive",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        27,
        7,
        "unlit-lantern"
      ],
      [
        12,
        30,
        "unlit-lantern"
      ],
      [
        39,
        24,
        "unlit-lantern"
      ],
      [
        48,
        40,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Broad public ledger hall",
        "uses": [
          "public-hall",
          "service-counter",
          "public-circulation"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 42,
          "z1": 18
        },
        "target": [
          24,
          13
        ]
      },
      {
        "name": "West vault",
        "uses": [
          "vault"
        ],
        "bounds": {
          "x0": 6,
          "z0": 20,
          "x1": 16,
          "z1": 39
        },
        "target": [
          11,
          30
        ]
      },
      {
        "name": "East accounting wing",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 32,
          "z0": 20,
          "x1": 42,
          "z1": 31
        },
        "target": [
          37,
          25
        ]
      },
      {
        "name": "Offset records annex",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 44,
          "z0": 24,
          "x1": 54,
          "z1": 31
        },
        "target": [
          50,
          28
        ]
      },
      {
        "name": "South vault",
        "uses": [
          "vault"
        ],
        "bounds": {
          "x0": 32,
          "z0": 33,
          "x1": 54,
          "z1": 41
        },
        "target": [
          43,
          38
        ]
      },
      {
        "name": "Covered return passage",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 18,
          "z0": 36,
          "x1": 30,
          "z1": 39
        },
        "target": [
          24,
          36
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-hall",
        "double entrance"
      ],
      [
        "public-hall",
        "vault",
        "west portal"
      ],
      [
        "public-hall",
        "administrative-office",
        "east portal"
      ],
      [
        "administrative-office",
        "archive",
        "annex portal"
      ],
      [
        "administrative-office",
        "vault",
        "south portal"
      ],
      [
        "vault",
        "public-circulation",
        "return portals"
      ]
    ],
    "signature": "Wide public bank hall with asymmetric secure wings and a covered return around an open courtyard. No banking gameplay or inventory.",
    "windows": [
      [
        5,
        7
      ],
      [
        5,
        12
      ],
      [
        5,
        17
      ],
      [
        7,
        5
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
        22,
        19
      ],
      [
        27,
        5
      ],
      [
        27,
        19
      ],
      [
        32,
        5
      ],
      [
        37,
        5
      ],
      [
        42,
        5
      ],
      [
        43,
        7
      ],
      [
        43,
        12
      ],
      [
        43,
        17
      ],
      [
        5,
        22
      ],
      [
        5,
        27
      ],
      [
        5,
        32
      ],
      [
        5,
        37
      ],
      [
        7,
        40
      ],
      [
        12,
        40
      ],
      [
        17,
        22
      ],
      [
        17,
        27
      ],
      [
        17,
        32
      ],
      [
        17,
        40
      ],
      [
        31,
        22
      ],
      [
        31,
        27
      ],
      [
        31,
        32
      ],
      [
        43,
        22
      ],
      [
        47,
        23
      ],
      [
        52,
        23
      ],
      [
        55,
        27
      ],
      [
        55,
        32
      ],
      [
        32,
        42
      ],
      [
        37,
        42
      ],
      [
        42,
        42
      ],
      [
        47,
        42
      ],
      [
        52,
        42
      ],
      [
        55,
        37
      ],
      [
        22,
        35
      ],
      [
        22,
        40
      ],
      [
        27,
        35
      ],
      [
        27,
        40
      ]
    ]
  },
  {
    "category": "general-store",
    "biome": "snow",
    "size": "small",
    "variation": 2,
    "title": "Frostwick Bent-Supply Lodge",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        7,
        4,
        29,
        14
      ],
      [
        7,
        14,
        16,
        29
      ],
      [
        16,
        22,
        34,
        29
      ],
      [
        28,
        29,
        39,
        34
      ]
    ],
    "partitions": [
      [
        "z",
        14,
        7,
        16,
        [
          11,
          12
        ]
      ],
      [
        "x",
        16,
        22,
        29,
        [
          25,
          26
        ]
      ],
      [
        "z",
        29,
        28,
        34,
        [
          30,
          31
        ]
      ]
    ],
    "entry": [
      [
        20,
        4
      ],
      [
        21,
        4
      ]
    ],
    "posts": [
      [
        11,
        8
      ],
      [
        25,
        10
      ],
      [
        10,
        19
      ],
      [
        13,
        26
      ],
      [
        22,
        25
      ],
      [
        32,
        24
      ],
      [
        36,
        31
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        9,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        27,
        6,
        "goods-display",
        "pack5:087"
      ],
      [
        9,
        12,
        "goods-display",
        "pack5:087"
      ],
      [
        9,
        16,
        "storage",
        "pack4:057"
      ],
      [
        14,
        27,
        "storage",
        "pack4:057"
      ],
      [
        18,
        24,
        "goods-display",
        "pack5:087"
      ],
      [
        32,
        27,
        "service-table",
        "pack4:059"
      ],
      [
        37,
        32,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        17,
        6,
        "unlit-lantern"
      ],
      [
        11,
        23,
        "unlit-lantern"
      ],
      [
        25,
        27,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Snowward sales chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 5,
          "x1": 28,
          "z1": 13
        },
        "target": [
          19,
          10
        ]
      },
      {
        "name": "Sheltered stock wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 8,
          "z0": 15,
          "x1": 15,
          "z1": 28
        },
        "target": [
          12,
          22
        ]
      },
      {
        "name": "Rear supplies gallery",
        "uses": [
          "display-shelves",
          "public-circulation"
        ],
        "bounds": {
          "x0": 17,
          "z0": 23,
          "x1": 33,
          "z1": 28
        },
        "target": [
          25,
          25
        ]
      },
      {
        "name": "Offset packing annex",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "z0": 30,
          "x1": 38,
          "z1": 33
        },
        "target": [
          33,
          31
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double entrance"
      ],
      [
        "sales-floor",
        "storage",
        "double portal"
      ],
      [
        "storage",
        "display-shelves",
        "double portal"
      ],
      [
        "display-shelves",
        "storage",
        "double portal"
      ]
    ],
    "signature": "A broad snow shelter turns down a narrow stock wing and across a rear supply gallery into a low offset packing annex.",
    "windows": [
      [
        7,
        7
      ],
      [
        7,
        12
      ],
      [
        12,
        4
      ],
      [
        17,
        4
      ],
      [
        17,
        14
      ],
      [
        22,
        14
      ],
      [
        27,
        4
      ],
      [
        27,
        14
      ],
      [
        29,
        7
      ],
      [
        29,
        12
      ],
      [
        7,
        17
      ],
      [
        7,
        22
      ],
      [
        7,
        27
      ],
      [
        12,
        29
      ],
      [
        16,
        17
      ],
      [
        17,
        22
      ],
      [
        17,
        29
      ],
      [
        22,
        22
      ],
      [
        22,
        29
      ],
      [
        27,
        22
      ],
      [
        27,
        29
      ],
      [
        32,
        22
      ],
      [
        34,
        27
      ],
      [
        28,
        32
      ],
      [
        32,
        34
      ],
      [
        37,
        29
      ],
      [
        37,
        34
      ],
      [
        39,
        32
      ]
    ]
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:013',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',M.floor,'full oak deck');put(x,7,z,'roof',roof,'deck-backed roof covering');}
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
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'full oak deck with one layer of physical roof covering; interior span unqualified',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}










export function getEn24Buildings(){return SPECS.map(build);}
