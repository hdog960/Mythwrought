// EN35 original coordinate-authored commerce candidates; no world placement.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 1,
    "title": "Fernmantle Staggered Companion Arcade",
    "extents": {
      "x": 57,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        4,
        5,
        17,
        16
      ],
      [
        17,
        10,
        30,
        23
      ],
      [
        30,
        18,
        43,
        29
      ],
      [
        43,
        23,
        52,
        35
      ]
    ],
    "partitions": [
      [
        "x",
        17,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        30,
        18,
        23,
        [
          20,
          21
        ]
      ],
      [
        "x",
        43,
        23,
        29,
        [
          25,
          26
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
        14,
        12
      ],
      [
        21,
        14
      ],
      [
        26,
        19
      ],
      [
        34,
        22
      ],
      [
        40,
        26
      ],
      [
        47,
        28
      ],
      [
        49,
        32
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        6,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        15,
        7,
        "supply-display",
        "pack5:087"
      ],
      [
        20,
        12,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        27,
        21,
        "supply-display",
        "pack5:087"
      ],
      [
        32,
        20,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        40,
        28,
        "storage",
        "pack4:057"
      ],
      [
        45,
        24,
        "storage",
        "pack4:057"
      ],
      [
        50,
        34,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        9,
        "unlit-lantern"
      ],
      [
        24,
        16,
        "unlit-lantern"
      ],
      [
        36,
        25,
        "unlit-lantern"
      ],
      [
        48,
        30,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West service lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 6,
          "x1": 16,
          "z1": 15
        },
        "target": [
          11,
          11
        ]
      },
      {
        "name": "Raised-looking empty display arcade",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 18,
          "z0": 11,
          "x1": 29,
          "z1": 22
        },
        "target": [
          24,
          20
        ]
      },
      {
        "name": "Eastern companion supply gallery",
        "uses": [
          "empty-animal-display",
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 19,
          "x1": 42,
          "z1": 28
        },
        "target": [
          37,
          24
        ]
      },
      {
        "name": "Sealed stock lodge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 44,
          "z0": 24,
          "x1": 51,
          "z1": 34
        },
        "target": [
          48,
          27
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north pair"
      ],
      [
        "sales-floor",
        "empty-animal-display",
        "staggered middle pairs"
      ],
      [
        "empty-animal-display",
        "storage",
        "east pair"
      ]
    ],
    "signature": "Four offset lodge masses step southeast in a narrow diagonal chain, with empty display rooms and separate stock lodge.",
    "windows": [
      [
        4,
        8
      ],
      [
        4,
        13
      ],
      [
        6,
        5
      ],
      [
        15,
        5
      ],
      [
        7,
        16
      ],
      [
        14,
        16
      ],
      [
        17,
        7
      ],
      [
        20,
        10
      ],
      [
        25,
        10
      ],
      [
        28,
        10
      ],
      [
        17,
        20
      ],
      [
        21,
        23
      ],
      [
        26,
        23
      ],
      [
        30,
        13
      ],
      [
        30,
        16
      ],
      [
        33,
        18
      ],
      [
        38,
        18
      ],
      [
        41,
        18
      ],
      [
        30,
        26
      ],
      [
        34,
        29
      ],
      [
        39,
        29
      ],
      [
        43,
        20
      ],
      [
        46,
        23
      ],
      [
        50,
        23
      ],
      [
        52,
        26
      ],
      [
        52,
        31
      ],
      [
        43,
        32
      ],
      [
        46,
        35
      ],
      [
        50,
        35
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Duneglass Split-Court Apothecary",
    "extents": {
      "x": 51,
      "y": 10,
      "z": 49
    },
    "parts": [
      [
        17,
        4,
        30,
        14
      ],
      [
        5,
        14,
        41,
        22
      ],
      [
        5,
        22,
        15,
        39
      ],
      [
        30,
        22,
        41,
        42
      ]
    ],
    "partitions": [
      [
        "z",
        14,
        17,
        30,
        [
          23,
          24
        ]
      ],
      [
        "z",
        22,
        5,
        15,
        [
          10,
          11
        ]
      ],
      [
        "z",
        22,
        30,
        41,
        [
          35,
          36
        ]
      ]
    ],
    "entry": [
      [
        23,
        4
      ],
      [
        24,
        4
      ]
    ],
    "posts": [
      [
        20,
        8
      ],
      [
        27,
        10
      ],
      [
        9,
        18
      ],
      [
        22,
        18
      ],
      [
        35,
        18
      ],
      [
        10,
        28
      ],
      [
        11,
        35
      ],
      [
        35,
        28
      ],
      [
        37,
        36
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        19,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        28,
        7,
        "potion-display",
        "pack5:087"
      ],
      [
        8,
        16,
        "potion-display",
        "pack5:087"
      ],
      [
        38,
        16,
        "storage",
        "pack4:057"
      ],
      [
        7,
        25,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        13,
        36,
        "storage",
        "pack4:057"
      ],
      [
        32,
        25,
        "storage",
        "pack4:057"
      ],
      [
        39,
        40,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        25,
        9,
        "unlit-lantern"
      ],
      [
        17,
        19,
        "unlit-lantern"
      ],
      [
        12,
        31,
        "unlit-lantern"
      ],
      [
        34,
        33,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northern service vestibule",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 18,
          "z0": 5,
          "x1": 29,
          "z1": 13
        },
        "target": [
          24,
          10
        ]
      },
      {
        "name": "Cross-court display exchange",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 6,
          "z0": 15,
          "x1": 40,
          "z1": 21
        },
        "target": [
          25,
          18
        ]
      },
      {
        "name": "West alchemical preparation wing",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 6,
          "z0": 23,
          "x1": 14,
          "z1": 38
        },
        "target": [
          11,
          30
        ]
      },
      {
        "name": "Long east sealed storage",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 23,
          "x1": 40,
          "z1": 41
        },
        "target": [
          36,
          34
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north pair"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "west pair"
      ],
      [
        "sales-floor",
        "storage",
        "east pair"
      ]
    ],
    "signature": "A narrow northern vestibule opens to a crossbar, with two deep isolated southern wings framing a broad open court.",
    "windows": [
      [
        17,
        7
      ],
      [
        17,
        11
      ],
      [
        30,
        7
      ],
      [
        30,
        11
      ],
      [
        19,
        4
      ],
      [
        28,
        4
      ],
      [
        7,
        14
      ],
      [
        12,
        14
      ],
      [
        34,
        14
      ],
      [
        39,
        14
      ],
      [
        5,
        17
      ],
      [
        5,
        26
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
        15,
        25
      ],
      [
        15,
        30
      ],
      [
        15,
        36
      ],
      [
        8,
        39
      ],
      [
        13,
        39
      ],
      [
        20,
        22
      ],
      [
        26,
        22
      ],
      [
        30,
        26
      ],
      [
        30,
        31
      ],
      [
        30,
        37
      ],
      [
        41,
        17
      ],
      [
        41,
        26
      ],
      [
        41,
        32
      ],
      [
        41,
        38
      ],
      [
        33,
        42
      ],
      [
        38,
        42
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
export function getEn35Buildings(){return SPECS.map(build);}
