// EN40 original coordinate-authored commerce candidates; no world placement.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Starcrag Forked Observatory Exchange",
    "extents": {
      "x": 79,
      "y": 10,
      "z": 72
    },
    "parts": [
      [
        28,
        7,
        44,
        24
      ],
      [
        8,
        24,
        64,
        36
      ],
      [
        8,
        36,
        21,
        59
      ],
      [
        21,
        48,
        39,
        59
      ],
      [
        48,
        36,
        64,
        48
      ],
      [
        58,
        48,
        71,
        65
      ]
    ],
    "partitions": [
      [
        "z",
        24,
        28,
        44,
        [
          35,
          36
        ]
      ],
      [
        "z",
        36,
        8,
        21,
        [
          14,
          15
        ]
      ],
      [
        "x",
        21,
        48,
        59,
        [
          53,
          54
        ]
      ],
      [
        "z",
        36,
        48,
        64,
        [
          55,
          56
        ]
      ],
      [
        "z",
        48,
        58,
        64,
        [
          61,
          62
        ]
      ]
    ],
    "entry": [
      [
        35,
        7
      ],
      [
        36,
        7
      ]
    ],
    "posts": [
      [
        32,
        12
      ],
      [
        40,
        19
      ],
      [
        12,
        28
      ],
      [
        19,
        32
      ],
      [
        29,
        29
      ],
      [
        40,
        31
      ],
      [
        51,
        29
      ],
      [
        60,
        32
      ],
      [
        12,
        42
      ],
      [
        16,
        51
      ],
      [
        25,
        52
      ],
      [
        34,
        55
      ],
      [
        52,
        41
      ],
      [
        61,
        43
      ],
      [
        62,
        54
      ],
      [
        67,
        60
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        30,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        42,
        9,
        "arcane-display",
        "pack5:087"
      ],
      [
        10,
        26,
        "arcane-display",
        "pack5:087"
      ],
      [
        62,
        26,
        "arcane-display",
        "pack5:087"
      ],
      [
        10,
        39,
        "arcane-display",
        "pack5:087"
      ],
      [
        19,
        57,
        "storage",
        "pack4:057"
      ],
      [
        23,
        50,
        "storage",
        "pack4:057"
      ],
      [
        37,
        57,
        "storage",
        "pack4:057"
      ],
      [
        50,
        38,
        "arcane-display",
        "pack5:087"
      ],
      [
        62,
        46,
        "storage",
        "pack4:057"
      ],
      [
        60,
        50,
        "storage",
        "pack4:057"
      ],
      [
        69,
        63,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        36,
        15,
        "unlit-lantern"
      ],
      [
        25,
        30,
        "unlit-lantern"
      ],
      [
        45,
        30,
        "unlit-lantern"
      ],
      [
        14,
        46,
        "unlit-lantern"
      ],
      [
        30,
        54,
        "unlit-lantern"
      ],
      [
        56,
        42,
        "unlit-lantern"
      ],
      [
        64,
        57,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northern instrument lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 29,
          "z0": 8,
          "x1": 43,
          "z1": 23
        },
        "target": [
          36,
          16
        ]
      },
      {
        "name": "Long relic gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 9,
          "z0": 25,
          "x1": 63,
          "z1": 35
        },
        "target": [
          36,
          30
        ]
      },
      {
        "name": "Western observation wing",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 9,
          "z0": 37,
          "x1": 20,
          "z1": 58
        },
        "target": [
          15,
          47
        ]
      },
      {
        "name": "Inner west archive",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 22,
          "z0": 49,
          "x1": 38,
          "z1": 58
        },
        "target": [
          30,
          53
        ]
      },
      {
        "name": "Eastern crystal hall",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 49,
          "z0": 37,
          "x1": 63,
          "z1": 47
        },
        "target": [
          56,
          44
        ]
      },
      {
        "name": "Offset eastern reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 59,
          "z0": 49,
          "x1": 70,
          "z1": 64
        },
        "target": [
          65,
          56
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
        "arcane-display",
        "gallery"
      ],
      [
        "arcane-display",
        "storage",
        "west and east pairs"
      ]
    ],
    "signature": "A ridge observatory market with a long transverse gallery and two offset hooked southern wings framing a broad open court.",
    "windows": [
      [
        28,
        8
      ],
      [
        28,
        14
      ],
      [
        28,
        20
      ],
      [
        32,
        7
      ],
      [
        44,
        8
      ],
      [
        44,
        14
      ],
      [
        44,
        20
      ],
      [
        8,
        26
      ],
      [
        8,
        32
      ],
      [
        14,
        24
      ],
      [
        20,
        24
      ],
      [
        26,
        24
      ],
      [
        26,
        36
      ],
      [
        32,
        36
      ],
      [
        38,
        36
      ],
      [
        44,
        36
      ],
      [
        50,
        24
      ],
      [
        56,
        24
      ],
      [
        62,
        24
      ],
      [
        64,
        26
      ],
      [
        64,
        32
      ],
      [
        8,
        38
      ],
      [
        8,
        44
      ],
      [
        8,
        50
      ],
      [
        8,
        56
      ],
      [
        14,
        59
      ],
      [
        20,
        59
      ],
      [
        21,
        38
      ],
      [
        21,
        44
      ],
      [
        26,
        48
      ],
      [
        26,
        59
      ],
      [
        32,
        48
      ],
      [
        32,
        59
      ],
      [
        38,
        48
      ],
      [
        38,
        59
      ],
      [
        39,
        50
      ],
      [
        39,
        56
      ],
      [
        48,
        38
      ],
      [
        48,
        44
      ],
      [
        50,
        48
      ],
      [
        56,
        48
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
        58,
        50
      ],
      [
        58,
        56
      ],
      [
        58,
        62
      ],
      [
        62,
        65
      ],
      [
        68,
        48
      ],
      [
        68,
        65
      ],
      [
        71,
        50
      ],
      [
        71,
        56
      ],
      [
        71,
        62
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Dunewheat Bent Caravan Bakehouse",
    "extents": {
      "x": 78,
      "y": 10,
      "z": 73
    },
    "parts": [
      [
        6,
        6,
        26,
        24
      ],
      [
        26,
        16,
        49,
        28
      ],
      [
        49,
        16,
        65,
        43
      ],
      [
        34,
        32,
        49,
        43
      ],
      [
        21,
        39,
        34,
        57
      ],
      [
        34,
        49,
        57,
        64
      ]
    ],
    "partitions": [
      [
        "x",
        26,
        16,
        24,
        [
          19,
          20
        ]
      ],
      [
        "x",
        49,
        16,
        28,
        [
          22,
          23
        ]
      ],
      [
        "x",
        49,
        32,
        43,
        [
          37,
          38
        ]
      ],
      [
        "x",
        34,
        39,
        43,
        [
          40,
          41
        ]
      ],
      [
        "x",
        34,
        49,
        57,
        [
          53,
          54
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
        12
      ],
      [
        22,
        13
      ],
      [
        14,
        20
      ],
      [
        31,
        20
      ],
      [
        43,
        24
      ],
      [
        53,
        21
      ],
      [
        61,
        29
      ],
      [
        54,
        37
      ],
      [
        38,
        36
      ],
      [
        45,
        40
      ],
      [
        25,
        45
      ],
      [
        30,
        50
      ],
      [
        25,
        54
      ],
      [
        38,
        53
      ],
      [
        48,
        54
      ],
      [
        52,
        60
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
        24,
        8,
        "food-display",
        "pack5:087"
      ],
      [
        28,
        18,
        "food-display",
        "pack5:087"
      ],
      [
        47,
        18,
        "food-display",
        "pack5:087"
      ],
      [
        51,
        18,
        "oven",
        "pack5:090"
      ],
      [
        63,
        18,
        "food-preparation",
        "pack5:087"
      ],
      [
        63,
        41,
        "storage",
        "pack4:057"
      ],
      [
        36,
        34,
        "food-preparation",
        "pack5:087"
      ],
      [
        47,
        41,
        "storage",
        "pack4:057"
      ],
      [
        23,
        41,
        "storage",
        "pack4:057"
      ],
      [
        23,
        55,
        "storage",
        "pack4:057"
      ],
      [
        36,
        51,
        "storage",
        "pack4:057"
      ],
      [
        55,
        62,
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
        57,
        30,
        "unlit-lantern"
      ],
      [
        42,
        38,
        "unlit-lantern"
      ],
      [
        27,
        48,
        "unlit-lantern"
      ],
      [
        46,
        58,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northwest bread market",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 7,
          "x1": 25,
          "z1": 23
        },
        "target": [
          16,
          14
        ]
      },
      {
        "name": "Caravan sales gallery",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 27,
          "z0": 17,
          "x1": 48,
          "z1": 27
        },
        "target": [
          37,
          23
        ]
      },
      {
        "name": "Eastern oven and preparation hall",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 50,
          "z0": 17,
          "x1": 64,
          "z1": 42
        },
        "target": [
          57,
          32
        ]
      },
      {
        "name": "Inner preparation lodge",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 35,
          "z0": 33,
          "x1": 48,
          "z1": 42
        },
        "target": [
          41,
          39
        ]
      },
      {
        "name": "West flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 22,
          "z0": 40,
          "x1": 33,
          "z1": 56
        },
        "target": [
          28,
          47
        ]
      },
      {
        "name": "South caravan stock hall",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 35,
          "z0": 50,
          "x1": 56,
          "z1": 63
        },
        "target": [
          46,
          57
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
        "oven",
        "east pair"
      ],
      [
        "oven",
        "food-preparation",
        "inward pair"
      ],
      [
        "food-preparation",
        "storage",
        "reserve pair"
      ],
      [
        "storage",
        "storage",
        "south pair"
      ]
    ],
    "signature": "A bent caravan exchange curls around an unbuilt dry court, following a zigzag from northwest bread market to eastern oven hall and southern stock hall.",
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
        8,
        24
      ],
      [
        14,
        24
      ],
      [
        20,
        6
      ],
      [
        20,
        24
      ],
      [
        26,
        8
      ],
      [
        26,
        14
      ],
      [
        26,
        26
      ],
      [
        32,
        16
      ],
      [
        32,
        28
      ],
      [
        38,
        16
      ],
      [
        38,
        28
      ],
      [
        44,
        16
      ],
      [
        44,
        28
      ],
      [
        50,
        16
      ],
      [
        50,
        43
      ],
      [
        56,
        16
      ],
      [
        56,
        43
      ],
      [
        62,
        16
      ],
      [
        62,
        43
      ],
      [
        65,
        20
      ],
      [
        65,
        26
      ],
      [
        65,
        32
      ],
      [
        65,
        38
      ],
      [
        38,
        32
      ],
      [
        38,
        43
      ],
      [
        44,
        32
      ],
      [
        44,
        43
      ],
      [
        21,
        44
      ],
      [
        21,
        50
      ],
      [
        21,
        56
      ],
      [
        26,
        39
      ],
      [
        26,
        57
      ],
      [
        32,
        39
      ],
      [
        32,
        57
      ],
      [
        34,
        44
      ],
      [
        34,
        62
      ],
      [
        38,
        49
      ],
      [
        38,
        64
      ],
      [
        44,
        49
      ],
      [
        44,
        64
      ],
      [
        50,
        49
      ],
      [
        50,
        64
      ],
      [
        56,
        49
      ],
      [
        56,
        64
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
        57,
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
export function getEn40Buildings(){return SPECS.map(build);}
