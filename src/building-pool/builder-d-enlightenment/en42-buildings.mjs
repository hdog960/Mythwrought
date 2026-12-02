// EN42 D-owned independently authored coordinate plans. Retained isolated full-deck compiler.
const SPECS=[
  {
    "category": "potion-shop",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 4,
    "title": "Moonfen Split-Spur Apothecary",
    "extents": {
      "x": 73,
      "y": 10,
      "z": 72
    },
    "parts": [
      [
        6,
        7,
        25,
        26
      ],
      [
        25,
        17,
        58,
        28
      ],
      [
        44,
        5,
        58,
        17
      ],
      [
        49,
        28,
        64,
        51
      ],
      [
        30,
        39,
        49,
        51
      ],
      [
        30,
        51,
        43,
        65
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        17,
        26,
        [
          20,
          21
        ]
      ],
      [
        "z",
        17,
        44,
        58,
        [
          50,
          51
        ]
      ],
      [
        "z",
        28,
        49,
        58,
        [
          53,
          54
        ]
      ],
      [
        "x",
        49,
        39,
        51,
        [
          44,
          45
        ]
      ],
      [
        "z",
        51,
        30,
        43,
        [
          36,
          37
        ]
      ]
    ],
    "entry": [
      [
        15,
        7
      ],
      [
        16,
        7
      ]
    ],
    "posts": [
      [
        10,
        12
      ],
      [
        20,
        19
      ],
      [
        31,
        21
      ],
      [
        40,
        24
      ],
      [
        48,
        11
      ],
      [
        54,
        13
      ],
      [
        52,
        23
      ],
      [
        57,
        34
      ],
      [
        61,
        44
      ],
      [
        54,
        46
      ],
      [
        34,
        43
      ],
      [
        44,
        46
      ],
      [
        34,
        56
      ],
      [
        39,
        61
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        8,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        23,
        9,
        "potion-display",
        "pack5:087"
      ],
      [
        27,
        19,
        "potion-display",
        "pack5:087"
      ],
      [
        43,
        19,
        "potion-display",
        "pack5:087"
      ],
      [
        46,
        7,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        56,
        7,
        "storage",
        "pack4:057"
      ],
      [
        51,
        30,
        "potion-display",
        "pack5:087"
      ],
      [
        62,
        30,
        "potion-display",
        "pack5:087"
      ],
      [
        62,
        49,
        "storage",
        "pack4:057"
      ],
      [
        32,
        41,
        "storage",
        "pack4:057"
      ],
      [
        47,
        49,
        "storage",
        "pack4:057"
      ],
      [
        32,
        63,
        "storage",
        "pack4:057"
      ],
      [
        41,
        63,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        16,
        15,
        "unlit-lantern"
      ],
      [
        36,
        22,
        "unlit-lantern"
      ],
      [
        51,
        10,
        "unlit-lantern"
      ],
      [
        56,
        39,
        "unlit-lantern"
      ],
      [
        39,
        45,
        "unlit-lantern"
      ],
      [
        36,
        58,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West remedy market",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 8,
          "x1": 24,
          "z1": 25
        },
        "target": [
          16,
          17
        ]
      },
      {
        "name": "Long vial gallery",
        "uses": [
          "sales-floor",
          "potion-display"
        ],
        "bounds": {
          "x0": 26,
          "z0": 18,
          "x1": 57,
          "z1": 27
        },
        "target": [
          37,
          23
        ]
      },
      {
        "name": "Northern brewing lodge",
        "uses": [
          "alchemy-workspace",
          "storage"
        ],
        "bounds": {
          "x0": 45,
          "z0": 6,
          "x1": 57,
          "z1": 16
        },
        "target": [
          51,
          12
        ]
      },
      {
        "name": "East botanical gallery",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 50,
          "z0": 29,
          "x1": 63,
          "z1": 50
        },
        "target": [
          57,
          40
        ]
      },
      {
        "name": "Inward dry reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 40,
          "x1": 48,
          "z1": 50
        },
        "target": [
          40,
          45
        ]
      },
      {
        "name": "South tincture store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 52,
          "x1": 42,
          "z1": 64
        },
        "target": [
          36,
          57
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "entrance"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "north spur"
      ],
      [
        "sales-floor",
        "storage",
        "south reserve"
      ]
    ],
    "signature": "A long crosswise vial gallery connects a north brewing spur and a folded east-to-south reserve; an open woodland notch separates the two branches.",
    "windows": [
      [
        6,
        12
      ],
      [
        6,
        18
      ],
      [
        6,
        24
      ],
      [
        10,
        26
      ],
      [
        11,
        7
      ],
      [
        16,
        26
      ],
      [
        17,
        7
      ],
      [
        22,
        26
      ],
      [
        23,
        7
      ],
      [
        25,
        11
      ],
      [
        26,
        28
      ],
      [
        31,
        17
      ],
      [
        32,
        28
      ],
      [
        37,
        17
      ],
      [
        38,
        28
      ],
      [
        43,
        17
      ],
      [
        44,
        28
      ],
      [
        58,
        20
      ],
      [
        58,
        26
      ],
      [
        44,
        10
      ],
      [
        44,
        16
      ],
      [
        49,
        5
      ],
      [
        55,
        5
      ],
      [
        58,
        8
      ],
      [
        58,
        14
      ],
      [
        49,
        29
      ],
      [
        49,
        35
      ],
      [
        51,
        51
      ],
      [
        57,
        51
      ],
      [
        62,
        28
      ],
      [
        63,
        51
      ],
      [
        64,
        32
      ],
      [
        64,
        38
      ],
      [
        64,
        44
      ],
      [
        64,
        50
      ],
      [
        30,
        42
      ],
      [
        30,
        48
      ],
      [
        33,
        39
      ],
      [
        39,
        39
      ],
      [
        45,
        39
      ],
      [
        45,
        51
      ],
      [
        30,
        54
      ],
      [
        30,
        60
      ],
      [
        31,
        65
      ],
      [
        37,
        65
      ],
      [
        43,
        53
      ],
      [
        43,
        59
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 4,
    "title": "Hazelgrain Stepped Canopy Bakehouse",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 71
    },
    "parts": [
      [
        22,
        6,
        45,
        19
      ],
      [
        12,
        19,
        34,
        32
      ],
      [
        4,
        32,
        23,
        49
      ],
      [
        23,
        39,
        46,
        49
      ],
      [
        46,
        32,
        64,
        49
      ],
      [
        52,
        49,
        64,
        64
      ]
    ],
    "partitions": [
      [
        "z",
        19,
        22,
        34,
        [
          27,
          28
        ]
      ],
      [
        "z",
        32,
        12,
        23,
        [
          17,
          18
        ]
      ],
      [
        "x",
        23,
        39,
        49,
        [
          43,
          44
        ]
      ],
      [
        "x",
        46,
        39,
        49,
        [
          43,
          44
        ]
      ],
      [
        "z",
        49,
        52,
        64,
        [
          57,
          58
        ]
      ]
    ],
    "entry": [
      [
        32,
        6
      ],
      [
        33,
        6
      ]
    ],
    "posts": [
      [
        26,
        11
      ],
      [
        40,
        14
      ],
      [
        16,
        23
      ],
      [
        28,
        27
      ],
      [
        9,
        37
      ],
      [
        19,
        43
      ],
      [
        13,
        45
      ],
      [
        28,
        43
      ],
      [
        41,
        45
      ],
      [
        50,
        37
      ],
      [
        59,
        41
      ],
      [
        58,
        46
      ],
      [
        56,
        55
      ],
      [
        60,
        60
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        24,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        43,
        8,
        "food-display",
        "pack5:087"
      ],
      [
        14,
        21,
        "food-display",
        "pack5:087"
      ],
      [
        32,
        30,
        "food-display",
        "pack5:087"
      ],
      [
        6,
        34,
        "oven",
        "pack5:090"
      ],
      [
        21,
        34,
        "food-preparation",
        "pack5:087"
      ],
      [
        6,
        47,
        "storage",
        "pack4:057"
      ],
      [
        25,
        41,
        "food-preparation",
        "pack5:087"
      ],
      [
        44,
        47,
        "storage",
        "pack4:057"
      ],
      [
        48,
        34,
        "food-preparation",
        "pack5:087"
      ],
      [
        62,
        34,
        "storage",
        "pack4:057"
      ],
      [
        54,
        51,
        "storage",
        "pack4:057"
      ],
      [
        62,
        62,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        33,
        12,
        "unlit-lantern"
      ],
      [
        23,
        25,
        "unlit-lantern"
      ],
      [
        14,
        40,
        "unlit-lantern"
      ],
      [
        35,
        44,
        "unlit-lantern"
      ],
      [
        55,
        42,
        "unlit-lantern"
      ],
      [
        58,
        57,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northern bread market",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 23,
          "z0": 7,
          "x1": 44,
          "z1": 18
        },
        "target": [
          34,
          13
        ]
      },
      {
        "name": "Offset customer gallery",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 13,
          "z0": 20,
          "x1": 33,
          "z1": 31
        },
        "target": [
          23,
          26
        ]
      },
      {
        "name": "West baking lodge",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 5,
          "z0": 33,
          "x1": 22,
          "z1": 48
        },
        "target": [
          13,
          41
        ]
      },
      {
        "name": "Linking preparation gallery",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 24,
          "z0": 40,
          "x1": 45,
          "z1": 48
        },
        "target": [
          34,
          45
        ]
      },
      {
        "name": "Eastern flour stock hall",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 47,
          "z0": 33,
          "x1": 63,
          "z1": 48
        },
        "target": [
          55,
          40
        ]
      },
      {
        "name": "South dry goods lodge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 53,
          "z0": 50,
          "x1": 63,
          "z1": 63
        },
        "target": [
          58,
          56
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "entrance"
      ],
      [
        "sales-floor",
        "oven",
        "west passage"
      ],
      [
        "oven",
        "food-preparation",
        "east gallery"
      ],
      [
        "food-preparation",
        "storage",
        "stock hall"
      ]
    ],
    "signature": "A descending staircase of unequal market and baking lodges bends west, then crosses a broad eastward preparation gallery ending in a southern flour annex.",
    "windows": [
      [
        22,
        8
      ],
      [
        22,
        14
      ],
      [
        24,
        6
      ],
      [
        30,
        6
      ],
      [
        35,
        19
      ],
      [
        36,
        6
      ],
      [
        41,
        19
      ],
      [
        42,
        6
      ],
      [
        45,
        9
      ],
      [
        45,
        15
      ],
      [
        12,
        24
      ],
      [
        12,
        30
      ],
      [
        17,
        19
      ],
      [
        28,
        32
      ],
      [
        34,
        20
      ],
      [
        34,
        26
      ],
      [
        4,
        38
      ],
      [
        4,
        44
      ],
      [
        5,
        49
      ],
      [
        10,
        32
      ],
      [
        11,
        49
      ],
      [
        17,
        49
      ],
      [
        23,
        37
      ],
      [
        27,
        39
      ],
      [
        29,
        49
      ],
      [
        33,
        39
      ],
      [
        35,
        49
      ],
      [
        39,
        39
      ],
      [
        41,
        49
      ],
      [
        45,
        39
      ],
      [
        46,
        38
      ],
      [
        47,
        49
      ],
      [
        52,
        32
      ],
      [
        58,
        32
      ],
      [
        64,
        38
      ],
      [
        64,
        44
      ],
      [
        52,
        50
      ],
      [
        52,
        56
      ],
      [
        52,
        62
      ],
      [
        56,
        64
      ],
      [
        62,
        64
      ],
      [
        64,
        50
      ],
      [
        64,
        56
      ],
      [
        64,
        62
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
export function getEn42Buildings(){return SPECS.map(build);}
