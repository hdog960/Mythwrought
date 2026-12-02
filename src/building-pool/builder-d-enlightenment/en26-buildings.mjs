// EN26 original source-only coordinate-authored shops. Isolated from EN24 source.
const SPECS=[
  {
    "category": "general-store",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Saffronwell Offset Caravan Store",
    "extents": {
      "x": 44,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        5,
        12,
        31,
        22
      ],
      [
        10,
        4,
        20,
        12
      ],
      [
        22,
        22,
        36,
        33
      ],
      [
        5,
        22,
        13,
        30
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        10,
        20,
        [
          14,
          15
        ]
      ],
      [
        "z",
        22,
        22,
        31,
        [
          26,
          27
        ]
      ],
      [
        "z",
        22,
        5,
        13,
        [
          9,
          10
        ]
      ]
    ],
    "entry": [
      [
        24,
        12
      ],
      [
        25,
        12
      ]
    ],
    "posts": [
      [
        8,
        16
      ],
      [
        18,
        17
      ],
      [
        28,
        18
      ],
      [
        12,
        7
      ],
      [
        24,
        26
      ],
      [
        33,
        28
      ],
      [
        7,
        26
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        29,
        14,
        "goods-display",
        "pack5:087"
      ],
      [
        12,
        6,
        "goods-display",
        "pack5:087"
      ],
      [
        19,
        10,
        "goods-display",
        "pack5:087"
      ],
      [
        24,
        24,
        "storage",
        "pack4:057"
      ],
      [
        34,
        31,
        "storage",
        "pack4:057"
      ],
      [
        7,
        24,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        19,
        15,
        "unlit-lantern"
      ],
      [
        16,
        8,
        "unlit-lantern"
      ],
      [
        30,
        26,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "East-west caravan sales nave",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 13,
          "x1": 30,
          "z1": 21
        },
        "target": [
          22,
          17
        ]
      },
      {
        "name": "Northward display bay",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 11,
          "z0": 5,
          "x1": 19,
          "z1": 11
        },
        "target": [
          16,
          9
        ]
      },
      {
        "name": "Southeast stock court",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 23,
          "z0": 23,
          "x1": 35,
          "z1": 32
        },
        "target": [
          28,
          28
        ]
      },
      {
        "name": "Short western packing bay",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 6,
          "z0": 23,
          "x1": 12,
          "z1": 29
        },
        "target": [
          10,
          26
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
        "display-shelves",
        "north pair"
      ],
      [
        "sales-floor",
        "storage",
        "two south pairs"
      ]
    ],
    "signature": "A narrow east-west caravan sales nave with a northward display spur, broad offset southeast stock wing and short west packing spur; recesses remain open to desert air.",
    "windows": [
      [
        5,
        17
      ],
      [
        5,
        22
      ],
      [
        7,
        12
      ],
      [
        17,
        22
      ],
      [
        22,
        12
      ],
      [
        27,
        12
      ],
      [
        31,
        17
      ],
      [
        10,
        7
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
        20,
        7
      ],
      [
        22,
        27
      ],
      [
        22,
        32
      ],
      [
        27,
        33
      ],
      [
        32,
        22
      ],
      [
        32,
        33
      ],
      [
        36,
        27
      ],
      [
        36,
        32
      ],
      [
        5,
        27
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
        13,
        27
      ]
    ]
  },
  {
    "category": "magic-shop",
    "biome": "mountain",
    "size": "small",
    "variation": 4,
    "title": "Quartzveil Three-Step Arcana House",
    "extents": {
      "x": 48,
      "y": 10,
      "z": 41
    },
    "parts": [
      [
        5,
        5,
        18,
        18
      ],
      [
        18,
        10,
        34,
        18
      ],
      [
        28,
        18,
        40,
        32
      ],
      [
        17,
        18,
        27,
        26
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        10,
        18,
        [
          13,
          14
        ]
      ],
      [
        "z",
        18,
        28,
        34,
        [
          31,
          32
        ]
      ],
      [
        "z",
        18,
        18,
        27,
        [
          22,
          23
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
        11
      ],
      [
        15,
        15
      ],
      [
        23,
        14
      ],
      [
        30,
        14
      ],
      [
        20,
        23
      ],
      [
        31,
        24
      ],
      [
        37,
        28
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
        16,
        7,
        "arcane-display",
        "pack5:087"
      ],
      [
        20,
        12,
        "arcane-display",
        "pack5:087"
      ],
      [
        32,
        12,
        "arcane-display",
        "pack5:087"
      ],
      [
        30,
        20,
        "storage",
        "pack4:057"
      ],
      [
        38,
        30,
        "storage",
        "pack4:057"
      ],
      [
        19,
        20,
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
        26,
        15,
        "unlit-lantern"
      ],
      [
        35,
        22,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "High approach service chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 17,
          "z1": 17
        },
        "target": [
          12,
          13
        ]
      },
      {
        "name": "Long arcane display bridge",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 19,
          "z0": 11,
          "x1": 33,
          "z1": 17
        },
        "target": [
          26,
          13
        ]
      },
      {
        "name": "Deep relic storage",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "z0": 19,
          "x1": 39,
          "z1": 31
        },
        "target": [
          34,
          25
        ]
      },
      {
        "name": "Short archive alcove",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 18,
          "z0": 19,
          "x1": 26,
          "z1": 25
        },
        "target": [
          23,
          22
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
        "arcane-display",
        "east pair"
      ],
      [
        "arcane-display",
        "storage",
        "two south pairs"
      ]
    ],
    "signature": "A three-step mountain shop with a tall-facing west entry, narrow east display bridge, short archive alcove and broad southeast relic chamber; no arcane gameplay.",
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
        7,
        18
      ],
      [
        12,
        18
      ],
      [
        17,
        5
      ],
      [
        18,
        7
      ],
      [
        22,
        10
      ],
      [
        27,
        10
      ],
      [
        32,
        10
      ],
      [
        34,
        12
      ],
      [
        34,
        17
      ],
      [
        28,
        27
      ],
      [
        32,
        32
      ],
      [
        37,
        18
      ],
      [
        37,
        32
      ],
      [
        40,
        22
      ],
      [
        40,
        27
      ],
      [
        17,
        22
      ],
      [
        22,
        26
      ],
      [
        27,
        26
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










export function getEn26Buildings(){return SPECS.map(build);}
