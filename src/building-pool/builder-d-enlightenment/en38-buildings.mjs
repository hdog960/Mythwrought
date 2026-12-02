// EN38 original coordinate-authored commerce candidates; no world placement.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Emberglass Crescent Relic Exchange",
    "extents": {
      "x": 78,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        6,
        6,
        22,
        24
      ],
      [
        22,
        13,
        40,
        24
      ],
      [
        40,
        6,
        68,
        24
      ],
      [
        50,
        24,
        68,
        47
      ],
      [
        32,
        36,
        50,
        47
      ],
      [
        32,
        47,
        45,
        58
      ]
    ],
    "partitions": [
      [
        "x",
        22,
        13,
        24,
        [
          18,
          19
        ]
      ],
      [
        "x",
        40,
        13,
        24,
        [
          18,
          19
        ]
      ],
      [
        "z",
        24,
        50,
        68,
        [
          58,
          59
        ]
      ],
      [
        "x",
        50,
        36,
        47,
        [
          41,
          42
        ]
      ],
      [
        "z",
        47,
        32,
        45,
        [
          38,
          39
        ]
      ]
    ],
    "entry": [
      [
        13,
        6
      ],
      [
        14,
        6
      ]
    ],
    "posts": [
      [
        10,
        11
      ],
      [
        18,
        17
      ],
      [
        28,
        17
      ],
      [
        35,
        20
      ],
      [
        44,
        11
      ],
      [
        55,
        12
      ],
      [
        63,
        19
      ],
      [
        54,
        30
      ],
      [
        64,
        35
      ],
      [
        57,
        43
      ],
      [
        36,
        40
      ],
      [
        44,
        44
      ],
      [
        36,
        51
      ],
      [
        42,
        55
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        8,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        20,
        8,
        "arcane-display",
        "pack5:087"
      ],
      [
        25,
        15,
        "arcane-display",
        "pack5:087"
      ],
      [
        37,
        15,
        "arcane-display",
        "pack5:087"
      ],
      [
        43,
        8,
        "arcane-display",
        "pack5:087"
      ],
      [
        66,
        8,
        "arcane-display",
        "pack5:087"
      ],
      [
        52,
        27,
        "arcane-display",
        "pack5:087"
      ],
      [
        66,
        45,
        "storage",
        "pack4:057"
      ],
      [
        34,
        38,
        "storage",
        "pack4:057"
      ],
      [
        47,
        45,
        "storage",
        "pack4:057"
      ],
      [
        34,
        49,
        "storage",
        "pack4:057"
      ],
      [
        43,
        56,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        14,
        "unlit-lantern"
      ],
      [
        31,
        19,
        "unlit-lantern"
      ],
      [
        50,
        16,
        "unlit-lantern"
      ],
      [
        60,
        33,
        "unlit-lantern"
      ],
      [
        40,
        42,
        "unlit-lantern"
      ],
      [
        39,
        53,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Western customer lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 7,
          "x1": 21,
          "z1": 23
        },
        "target": [
          14,
          15
        ]
      },
      {
        "name": "Narrow relic exchange",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 23,
          "z0": 14,
          "x1": 39,
          "z1": 23
        },
        "target": [
          31,
          20
        ]
      },
      {
        "name": "East ceremonial gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 41,
          "z0": 7,
          "x1": 67,
          "z1": 23
        },
        "target": [
          54,
          18
        ]
      },
      {
        "name": "Long southern arcana wing",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 51,
          "z0": 25,
          "x1": 67,
          "z1": 46
        },
        "target": [
          60,
          36
        ]
      },
      {
        "name": "Inward turning reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 33,
          "z0": 37,
          "x1": 49,
          "z1": 46
        },
        "target": [
          41,
          43
        ]
      },
      {
        "name": "Sealed crescent tip",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 33,
          "z0": 48,
          "x1": 44,
          "z1": 57
        },
        "target": [
          39,
          54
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
        "arcane-display",
        "gallery pairs"
      ],
      [
        "arcane-display",
        "storage",
        "inward pairs"
      ]
    ],
    "signature": "An asymmetric open crescent wraps a deep unbuilt court and ends in a narrow southern vault.",
    "windows": [
      [
        6,
        10
      ],
      [
        6,
        16
      ],
      [
        6,
        22
      ],
      [
        9,
        6
      ],
      [
        19,
        6
      ],
      [
        22,
        9
      ],
      [
        9,
        24
      ],
      [
        16,
        24
      ],
      [
        26,
        13
      ],
      [
        32,
        13
      ],
      [
        37,
        13
      ],
      [
        26,
        24
      ],
      [
        33,
        24
      ],
      [
        40,
        9
      ],
      [
        44,
        6
      ],
      [
        51,
        6
      ],
      [
        60,
        6
      ],
      [
        65,
        6
      ],
      [
        68,
        10
      ],
      [
        68,
        17
      ],
      [
        68,
        22
      ],
      [
        44,
        24
      ],
      [
        47,
        24
      ],
      [
        50,
        28
      ],
      [
        50,
        32
      ],
      [
        68,
        28
      ],
      [
        68,
        34
      ],
      [
        68,
        40
      ],
      [
        68,
        45
      ],
      [
        54,
        47
      ],
      [
        63,
        47
      ],
      [
        35,
        36
      ],
      [
        41,
        36
      ],
      [
        46,
        36
      ],
      [
        32,
        39
      ],
      [
        32,
        44
      ],
      [
        48,
        47
      ],
      [
        32,
        51
      ],
      [
        32,
        55
      ],
      [
        45,
        51
      ],
      [
        45,
        55
      ],
      [
        35,
        58
      ],
      [
        42,
        58
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Frostmill Three-Ledge Bakehouse",
    "extents": {
      "x": 77,
      "y": 10,
      "z": 68
    },
    "parts": [
      [
        28,
        4,
        43,
        17
      ],
      [
        9,
        17,
        57,
        28
      ],
      [
        9,
        28,
        24,
        47
      ],
      [
        43,
        28,
        57,
        59
      ],
      [
        24,
        38,
        36,
        47
      ],
      [
        30,
        47,
        36,
        59
      ]
    ],
    "partitions": [
      [
        "z",
        17,
        28,
        43,
        [
          35,
          36
        ]
      ],
      [
        "z",
        28,
        9,
        24,
        [
          16,
          17
        ]
      ],
      [
        "z",
        28,
        43,
        57,
        [
          49,
          50
        ]
      ],
      [
        "x",
        24,
        38,
        47,
        [
          42,
          43
        ]
      ],
      [
        "z",
        47,
        30,
        36,
        [
          33,
          34
        ]
      ]
    ],
    "entry": [
      [
        35,
        4
      ],
      [
        36,
        4
      ]
    ],
    "posts": [
      [
        32,
        9
      ],
      [
        40,
        12
      ],
      [
        13,
        21
      ],
      [
        21,
        23
      ],
      [
        31,
        22
      ],
      [
        40,
        24
      ],
      [
        49,
        22
      ],
      [
        53,
        25
      ],
      [
        13,
        33
      ],
      [
        20,
        42
      ],
      [
        47,
        34
      ],
      [
        53,
        41
      ],
      [
        47,
        49
      ],
      [
        53,
        55
      ],
      [
        28,
        42
      ],
      [
        33,
        52
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        30,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        41,
        6,
        "food-display",
        "pack5:087"
      ],
      [
        11,
        19,
        "food-display",
        "pack5:087"
      ],
      [
        55,
        19,
        "food-display",
        "pack5:087"
      ],
      [
        11,
        31,
        "oven",
        "pack5:090"
      ],
      [
        22,
        45,
        "food-preparation",
        "pack5:087"
      ],
      [
        45,
        31,
        "food-preparation",
        "pack5:087"
      ],
      [
        55,
        57,
        "storage",
        "pack4:057"
      ],
      [
        26,
        40,
        "storage",
        "pack4:057"
      ],
      [
        34,
        45,
        "storage",
        "pack4:057"
      ],
      [
        32,
        49,
        "storage",
        "pack4:057"
      ],
      [
        34,
        57,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        36,
        11,
        "unlit-lantern"
      ],
      [
        25,
        24,
        "unlit-lantern"
      ],
      [
        45,
        23,
        "unlit-lantern"
      ],
      [
        16,
        38,
        "unlit-lantern"
      ],
      [
        50,
        46,
        "unlit-lantern"
      ],
      [
        32,
        43,
        "unlit-lantern"
      ],
      [
        33,
        55,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northern service lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 29,
          "z0": 5,
          "x1": 42,
          "z1": 16
        },
        "target": [
          36,
          10
        ]
      },
      {
        "name": "Long bread market",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 10,
          "z0": 18,
          "x1": 56,
          "z1": 27
        },
        "target": [
          35,
          24
        ]
      },
      {
        "name": "West oven hall",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 10,
          "z0": 29,
          "x1": 23,
          "z1": 46
        },
        "target": [
          16,
          36
        ]
      },
      {
        "name": "Eastern preparation and stock hall",
        "uses": [
          "food-preparation",
          "storage"
        ],
        "bounds": {
          "x0": 44,
          "z0": 29,
          "x1": 56,
          "z1": 58
        },
        "target": [
          50,
          44
        ]
      },
      {
        "name": "Inward flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 25,
          "z0": 39,
          "x1": 35,
          "z1": 46
        },
        "target": [
          32,
          44
        ]
      },
      {
        "name": "South narrow dry vault",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 48,
          "x1": 35,
          "z1": 58
        },
        "target": [
          33,
          54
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
        "oven",
        "west pair"
      ],
      [
        "sales-floor",
        "food-preparation",
        "east pair"
      ],
      [
        "oven",
        "storage",
        "flour reserve pair"
      ],
      [
        "storage",
        "storage",
        "vault pair"
      ]
    ],
    "signature": "A shallow long market spans unequal southern oven and preparation ledges, with an inward flour reserve leading to a narrow detached-looking vault.",
    "windows": [
      [
        28,
        7
      ],
      [
        28,
        12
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
        30,
        4
      ],
      [
        41,
        4
      ],
      [
        9,
        20
      ],
      [
        9,
        25
      ],
      [
        13,
        17
      ],
      [
        20,
        17
      ],
      [
        25,
        17
      ],
      [
        46,
        17
      ],
      [
        51,
        17
      ],
      [
        55,
        17
      ],
      [
        27,
        28
      ],
      [
        33,
        28
      ],
      [
        39,
        28
      ],
      [
        57,
        20
      ],
      [
        57,
        25
      ],
      [
        9,
        32
      ],
      [
        9,
        38
      ],
      [
        9,
        44
      ],
      [
        24,
        32
      ],
      [
        24,
        35
      ],
      [
        12,
        47
      ],
      [
        19,
        47
      ],
      [
        43,
        32
      ],
      [
        43,
        38
      ],
      [
        43,
        44
      ],
      [
        43,
        50
      ],
      [
        43,
        56
      ],
      [
        57,
        32
      ],
      [
        57,
        38
      ],
      [
        57,
        44
      ],
      [
        57,
        50
      ],
      [
        57,
        56
      ],
      [
        46,
        59
      ],
      [
        53,
        59
      ],
      [
        27,
        38
      ],
      [
        33,
        38
      ],
      [
        36,
        41
      ],
      [
        36,
        45
      ],
      [
        26,
        47
      ],
      [
        30,
        51
      ],
      [
        30,
        55
      ],
      [
        36,
        51
      ],
      [
        36,
        55
      ],
      [
        33,
        59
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
export function getEn38Buildings(){return SPECS.map(build);}
