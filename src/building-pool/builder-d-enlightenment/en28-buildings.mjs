// EN28 original source-only coordinate-authored shops.
const SPECS=[
  {
    "category": "bank",
    "biome": "snow",
    "size": "small",
    "variation": 2,
    "title": "Frostledger Forked Treasury",
    "extents": {
      "x": 48,
      "y": 10,
      "z": 42
    },
    "parts": [
      [
        5,
        5,
        35,
        15
      ],
      [
        5,
        15,
        16,
        31
      ],
      [
        24,
        15,
        35,
        28
      ],
      [
        12,
        31,
        22,
        37
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        5,
        16,
        [
          10,
          11
        ]
      ],
      [
        "z",
        15,
        24,
        35,
        [
          29,
          30
        ]
      ],
      [
        "z",
        31,
        12,
        16,
        [
          13,
          14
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
        10,
        9
      ],
      [
        20,
        11
      ],
      [
        30,
        9
      ],
      [
        9,
        20
      ],
      [
        13,
        26
      ],
      [
        28,
        20
      ],
      [
        32,
        25
      ],
      [
        19,
        34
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
        33,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        7,
        18,
        "administrative-workspace",
        "pack5:091"
      ],
      [
        14,
        28,
        "records-storage",
        "pack4:057"
      ],
      [
        26,
        18,
        "vault-storage",
        "pack4:057"
      ],
      [
        33,
        26,
        "vault-storage",
        "pack4:057"
      ],
      [
        20,
        35,
        "reserve-storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        16,
        9,
        "unlit-lantern"
      ],
      [
        25,
        9,
        "unlit-lantern"
      ],
      [
        11,
        23,
        "unlit-lantern"
      ],
      [
        29,
        24,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Broad public teller hall",
        "uses": [
          "public-hall"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 34,
          "z1": 14
        },
        "target": [
          22,
          10
        ]
      },
      {
        "name": "Western ledger office",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 6,
          "z0": 16,
          "x1": 15,
          "z1": 30
        },
        "target": [
          11,
          21
        ]
      },
      {
        "name": "Eastern secured reserve",
        "uses": [
          "vault"
        ],
        "bounds": {
          "x0": 25,
          "z0": 16,
          "x1": 34,
          "z1": 27
        },
        "target": [
          29,
          23
        ]
      },
      {
        "name": "Rear archive extension",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 13,
          "z0": 32,
          "x1": 21,
          "z1": 36
        },
        "target": [
          17,
          34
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
        "administrative-office",
        "west pair"
      ],
      [
        "public-hall",
        "vault",
        "east pair"
      ],
      [
        "administrative-office",
        "administrative-office",
        "rear pair"
      ]
    ],
    "signature": "A broad snowward teller hall forks into two unequal secure wings around an open courtyard, with a rear offset archive. Source-only vault, not live security.",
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
        17,
        15
      ],
      [
        22,
        5
      ],
      [
        22,
        15
      ],
      [
        27,
        5
      ],
      [
        32,
        5
      ],
      [
        35,
        7
      ],
      [
        35,
        12
      ],
      [
        5,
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
        7,
        31
      ],
      [
        16,
        17
      ],
      [
        16,
        22
      ],
      [
        16,
        27
      ],
      [
        24,
        17
      ],
      [
        24,
        22
      ],
      [
        24,
        27
      ],
      [
        27,
        28
      ],
      [
        32,
        28
      ],
      [
        35,
        17
      ],
      [
        35,
        22
      ],
      [
        35,
        27
      ],
      [
        12,
        32
      ],
      [
        17,
        31
      ],
      [
        17,
        37
      ],
      [
        22,
        32
      ]
    ]
  },
  {
    "category": "pet-shop",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Dunepaw Crescent Supply Court",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 44
    },
    "parts": [
      [
        5,
        8,
        18,
        30
      ],
      [
        18,
        8,
        34,
        17
      ],
      [
        18,
        25,
        38,
        35
      ],
      [
        29,
        17,
        38,
        25
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        8,
        17,
        [
          13,
          14
        ]
      ],
      [
        "x",
        18,
        25,
        30,
        [
          27,
          28
        ]
      ],
      [
        "z",
        25,
        29,
        38,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        10,
        8
      ],
      [
        11,
        8
      ]
    ],
    "posts": [
      [
        9,
        14
      ],
      [
        14,
        20
      ],
      [
        9,
        26
      ],
      [
        24,
        12
      ],
      [
        31,
        13
      ],
      [
        34,
        21
      ],
      [
        25,
        30
      ],
      [
        35,
        31
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        16,
        10,
        "goods-display",
        "pack5:087"
      ],
      [
        21,
        10,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        32,
        10,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        31,
        19,
        "storage",
        "pack4:057"
      ],
      [
        36,
        23,
        "storage",
        "pack4:057"
      ],
      [
        20,
        28,
        "storage",
        "pack4:057"
      ],
      [
        36,
        33,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        18,
        "unlit-lantern"
      ],
      [
        27,
        14,
        "unlit-lantern"
      ],
      [
        34,
        18,
        "unlit-lantern"
      ],
      [
        29,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West trading gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 9,
          "x1": 17,
          "z1": 29
        },
        "target": [
          12,
          22
        ]
      },
      {
        "name": "North empty display arcade",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 19,
          "z0": 9,
          "x1": 33,
          "z1": 16
        },
        "target": [
          26,
          13
        ]
      },
      {
        "name": "East animal supply corridor",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 30,
          "z0": 18,
          "x1": 37,
          "z1": 24
        },
        "target": [
          34,
          22
        ]
      },
      {
        "name": "South packing chamber",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 19,
          "z0": 26,
          "x1": 37,
          "z1": 34
        },
        "target": [
          28,
          29
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double entry"
      ],
      [
        "sales-floor",
        "empty-animal-display",
        "north pair"
      ],
      [
        "sales-floor",
        "storage",
        "south pair"
      ],
      [
        "storage",
        "storage",
        "east pair"
      ]
    ],
    "signature": "An asymmetric crescent around a recessed desert courtyard, with a wide western sales wing, north display arcade and deep southern packing chamber. No live animals.",
    "windows": [
      [
        5,
        12
      ],
      [
        5,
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
        7,
        8
      ],
      [
        7,
        30
      ],
      [
        12,
        30
      ],
      [
        17,
        8
      ],
      [
        17,
        30
      ],
      [
        18,
        22
      ],
      [
        22,
        8
      ],
      [
        22,
        17
      ],
      [
        27,
        8
      ],
      [
        27,
        17
      ],
      [
        32,
        8
      ],
      [
        34,
        12
      ],
      [
        18,
        32
      ],
      [
        22,
        25
      ],
      [
        22,
        35
      ],
      [
        27,
        25
      ],
      [
        27,
        35
      ],
      [
        32,
        35
      ],
      [
        37,
        35
      ],
      [
        38,
        27
      ],
      [
        38,
        32
      ],
      [
        29,
        22
      ],
      [
        37,
        17
      ],
      [
        38,
        22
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
 const roof=['snow','mountain'].includes(s.biome)?'pack3:025':'pack3:023';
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










export function getEn28Buildings(){return SPECS.map(build);}
