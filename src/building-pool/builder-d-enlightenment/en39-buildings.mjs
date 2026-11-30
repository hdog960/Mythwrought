// EN39 original coordinate-authored commerce candidates; no world placement.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "snow",
    "size": "medium",
    "variation": 1,
    "title": "Rimehaven Offset Companion Cloister",
    "extents": {
      "x": 78,
      "y": 10,
      "z": 68
    },
    "parts": [
      [
        6,
        6,
        30,
        20
      ],
      [
        6,
        20,
        19,
        48
      ],
      [
        19,
        35,
        46,
        48
      ],
      [
        35,
        19,
        46,
        35
      ],
      [
        46,
        19,
        67,
        32
      ],
      [
        56,
        32,
        67,
        58
      ]
    ],
    "partitions": [
      [
        "z",
        20,
        6,
        19,
        [
          12,
          13
        ]
      ],
      [
        "x",
        19,
        35,
        48,
        [
          41,
          42
        ]
      ],
      [
        "z",
        35,
        35,
        46,
        [
          40,
          41
        ]
      ],
      [
        "x",
        46,
        19,
        32,
        [
          25,
          26
        ]
      ],
      [
        "z",
        32,
        56,
        67,
        [
          61,
          62
        ]
      ]
    ],
    "entry": [
      [
        15,
        6
      ],
      [
        16,
        6
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        25,
        14
      ],
      [
        10,
        25
      ],
      [
        15,
        32
      ],
      [
        10,
        43
      ],
      [
        24,
        39
      ],
      [
        31,
        44
      ],
      [
        42,
        44
      ],
      [
        39,
        24
      ],
      [
        43,
        30
      ],
      [
        51,
        23
      ],
      [
        63,
        27
      ],
      [
        59,
        38
      ],
      [
        64,
        46
      ],
      [
        60,
        54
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
        28,
        8,
        "supply-display",
        "pack5:087"
      ],
      [
        8,
        23,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        17,
        46,
        "storage",
        "pack4:057"
      ],
      [
        22,
        37,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        33,
        46,
        "storage",
        "pack4:057"
      ],
      [
        37,
        21,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        44,
        33,
        "storage",
        "pack4:057"
      ],
      [
        49,
        21,
        "supply-display",
        "pack5:087"
      ],
      [
        65,
        21,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        58,
        35,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        65,
        56,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        17,
        14,
        "unlit-lantern"
      ],
      [
        12,
        30,
        "unlit-lantern"
      ],
      [
        28,
        42,
        "unlit-lantern"
      ],
      [
        40,
        28,
        "unlit-lantern"
      ],
      [
        56,
        27,
        "unlit-lantern"
      ],
      [
        61,
        48,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North intake market",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 7,
          "x1": 29,
          "z1": 19
        },
        "target": [
          17,
          12
        ]
      },
      {
        "name": "West sheltered display",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 7,
          "z0": 21,
          "x1": 18,
          "z1": 47
        },
        "target": [
          12,
          34
        ]
      },
      {
        "name": "South connecting reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 20,
          "z0": 36,
          "x1": 45,
          "z1": 47
        },
        "target": [
          32,
          41
        ]
      },
      {
        "name": "Inward companion gallery",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 36,
          "z0": 20,
          "x1": 45,
          "z1": 34
        },
        "target": [
          41,
          27
        ]
      },
      {
        "name": "East supply exchange",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 47,
          "z0": 20,
          "x1": 66,
          "z1": 31
        },
        "target": [
          57,
          25
        ]
      },
      {
        "name": "Long east reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 57,
          "z0": 33,
          "x1": 66,
          "z1": 57
        },
        "target": [
          62,
          50
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "entry"
      ],
      [
        "sales-floor",
        "empty-animal-display",
        "west"
      ],
      [
        "empty-animal-display",
        "storage",
        "reserve"
      ],
      [
        "storage",
        "empty-animal-display",
        "inward and east"
      ],
      [
        "empty-animal-display",
        "storage",
        "east reserve"
      ]
    ],
    "signature": "A broken cloister around an open snow court with unequal west and east companion galleries and a bent southern corridor.",
    "windows": [
      [
        6,
        8
      ],
      [
        6,
        14
      ],
      [
        6,
        20
      ],
      [
        8,
        6
      ],
      [
        20,
        6
      ],
      [
        20,
        20
      ],
      [
        26,
        6
      ],
      [
        26,
        20
      ],
      [
        30,
        8
      ],
      [
        30,
        14
      ],
      [
        6,
        26
      ],
      [
        6,
        32
      ],
      [
        6,
        38
      ],
      [
        6,
        44
      ],
      [
        8,
        48
      ],
      [
        14,
        48
      ],
      [
        19,
        26
      ],
      [
        19,
        32
      ],
      [
        20,
        35
      ],
      [
        20,
        48
      ],
      [
        26,
        35
      ],
      [
        26,
        48
      ],
      [
        32,
        35
      ],
      [
        32,
        48
      ],
      [
        38,
        48
      ],
      [
        44,
        48
      ],
      [
        46,
        38
      ],
      [
        46,
        44
      ],
      [
        35,
        20
      ],
      [
        35,
        26
      ],
      [
        35,
        32
      ],
      [
        38,
        19
      ],
      [
        44,
        19
      ],
      [
        50,
        19
      ],
      [
        50,
        32
      ],
      [
        56,
        19
      ],
      [
        62,
        19
      ],
      [
        67,
        20
      ],
      [
        67,
        26
      ],
      [
        67,
        32
      ],
      [
        56,
        38
      ],
      [
        56,
        44
      ],
      [
        56,
        50
      ],
      [
        56,
        56
      ],
      [
        62,
        58
      ],
      [
        67,
        38
      ],
      [
        67,
        44
      ],
      [
        67,
        50
      ],
      [
        67,
        56
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Alderflask Crosswater Apothecary",
    "extents": {
      "x": 75,
      "y": 10,
      "z": 71
    },
    "parts": [
      [
        27,
        4,
        42,
        21
      ],
      [
        9,
        21,
        60,
        34
      ],
      [
        9,
        34,
        23,
        58
      ],
      [
        29,
        34,
        40,
        47
      ],
      [
        40,
        43,
        65,
        55
      ],
      [
        53,
        55,
        65,
        65
      ]
    ],
    "partitions": [
      [
        "z",
        21,
        27,
        42,
        [
          34,
          35
        ]
      ],
      [
        "z",
        34,
        9,
        23,
        [
          15,
          16
        ]
      ],
      [
        "z",
        34,
        29,
        40,
        [
          34,
          35
        ]
      ],
      [
        "x",
        40,
        43,
        47,
        [
          45,
          46
        ]
      ],
      [
        "z",
        55,
        53,
        65,
        [
          58,
          59
        ]
      ]
    ],
    "entry": [
      [
        34,
        4
      ],
      [
        35,
        4
      ]
    ],
    "posts": [
      [
        31,
        10
      ],
      [
        38,
        16
      ],
      [
        14,
        26
      ],
      [
        21,
        30
      ],
      [
        32,
        27
      ],
      [
        44,
        28
      ],
      [
        55,
        30
      ],
      [
        13,
        40
      ],
      [
        19,
        49
      ],
      [
        15,
        54
      ],
      [
        32,
        39
      ],
      [
        37,
        44
      ],
      [
        45,
        47
      ],
      [
        51,
        50
      ],
      [
        60,
        48
      ],
      [
        56,
        59
      ],
      [
        62,
        62
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        29,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        40,
        6,
        "potion-display",
        "pack5:087"
      ],
      [
        11,
        23,
        "potion-display",
        "pack5:087"
      ],
      [
        58,
        23,
        "potion-display",
        "pack5:087"
      ],
      [
        11,
        37,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        21,
        56,
        "storage",
        "pack4:057"
      ],
      [
        31,
        37,
        "potion-display",
        "pack5:087"
      ],
      [
        38,
        41,
        "storage",
        "pack4:057"
      ],
      [
        42,
        45,
        "storage",
        "pack4:057"
      ],
      [
        63,
        45,
        "potion-display",
        "pack5:087"
      ],
      [
        55,
        57,
        "storage",
        "pack4:057"
      ],
      [
        63,
        63,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        35,
        13,
        "unlit-lantern"
      ],
      [
        26,
        28,
        "unlit-lantern"
      ],
      [
        49,
        27,
        "unlit-lantern"
      ],
      [
        16,
        45,
        "unlit-lantern"
      ],
      [
        35,
        40,
        "unlit-lantern"
      ],
      [
        55,
        49,
        "unlit-lantern"
      ],
      [
        59,
        61,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North service pavilion",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 28,
          "z0": 5,
          "x1": 41,
          "z1": 20
        },
        "target": [
          35,
          12
        ]
      },
      {
        "name": "Wide botanical market",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 10,
          "z0": 22,
          "x1": 59,
          "z1": 33
        },
        "target": [
          35,
          28
        ]
      },
      {
        "name": "West brewing lodge",
        "uses": [
          "alchemy-workspace",
          "storage"
        ],
        "bounds": {
          "x0": 10,
          "z0": 35,
          "x1": 22,
          "z1": 57
        },
        "target": [
          16,
          46
        ]
      },
      {
        "name": "Central vial passage",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 30,
          "z0": 35,
          "x1": 39,
          "z1": 46
        },
        "target": [
          35,
          41
        ]
      },
      {
        "name": "East drying gallery",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 41,
          "z0": 44,
          "x1": 64,
          "z1": 54
        },
        "target": [
          51,
          49
        ]
      },
      {
        "name": "South-east sealed reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 54,
          "z0": 56,
          "x1": 64,
          "z1": 64
        },
        "target": [
          59,
          60
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "entry"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "west pair"
      ],
      [
        "sales-floor",
        "storage",
        "east bent passage"
      ],
      [
        "storage",
        "storage",
        "vault pair"
      ]
    ],
    "signature": "An uneven cross-shaped apothecary with a long botanical market, tall west brewing lodge and a stepped east drying gallery ending in an isolated reserve.",
    "windows": [
      [
        27,
        8
      ],
      [
        27,
        14
      ],
      [
        27,
        20
      ],
      [
        38,
        4
      ],
      [
        42,
        8
      ],
      [
        42,
        14
      ],
      [
        42,
        20
      ],
      [
        9,
        26
      ],
      [
        9,
        32
      ],
      [
        14,
        21
      ],
      [
        20,
        21
      ],
      [
        26,
        21
      ],
      [
        26,
        34
      ],
      [
        44,
        21
      ],
      [
        44,
        34
      ],
      [
        50,
        21
      ],
      [
        50,
        34
      ],
      [
        56,
        21
      ],
      [
        56,
        34
      ],
      [
        60,
        26
      ],
      [
        60,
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
        9,
        50
      ],
      [
        9,
        56
      ],
      [
        14,
        58
      ],
      [
        20,
        58
      ],
      [
        23,
        38
      ],
      [
        23,
        44
      ],
      [
        23,
        50
      ],
      [
        23,
        56
      ],
      [
        29,
        38
      ],
      [
        29,
        44
      ],
      [
        32,
        47
      ],
      [
        38,
        47
      ],
      [
        40,
        38
      ],
      [
        40,
        50
      ],
      [
        44,
        43
      ],
      [
        44,
        55
      ],
      [
        50,
        43
      ],
      [
        50,
        55
      ],
      [
        56,
        43
      ],
      [
        62,
        43
      ],
      [
        65,
        44
      ],
      [
        65,
        50
      ],
      [
        53,
        56
      ],
      [
        53,
        62
      ],
      [
        56,
        65
      ],
      [
        62,
        65
      ],
      [
        65,
        56
      ],
      [
        65,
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
export function getEn39Buildings(){return SPECS.map(build);}
