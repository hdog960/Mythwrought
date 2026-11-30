// EN32 original source-only coordinate-authored shops.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "mountain",
    "size": "small",
    "variation": 4,
    "title": "Cliffpaw Alpine Supply Lodge",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        5,
        5,
        18,
        20
      ],
      [
        18,
        10,
        34,
        20
      ],
      [
        29,
        20,
        40,
        35
      ],
      [
        15,
        29,
        29,
        35
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        10,
        20,
        [
          14,
          15
        ]
      ],
      [
        "z",
        20,
        29,
        34,
        [
          31,
          32
        ]
      ],
      [
        "x",
        29,
        29,
        35,
        [
          31,
          32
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
        10
      ],
      [
        14,
        17
      ],
      [
        23,
        13
      ],
      [
        30,
        16
      ],
      [
        33,
        25
      ],
      [
        36,
        32
      ],
      [
        19,
        32
      ],
      [
        24,
        33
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
        "empty-animal-display",
        "pack5:087"
      ],
      [
        21,
        12,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        32,
        12,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        31,
        23,
        "storage",
        "pack4:057"
      ],
      [
        38,
        33,
        "storage",
        "pack4:057"
      ],
      [
        17,
        31,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        12,
        "unlit-lantern"
      ],
      [
        26,
        17,
        "unlit-lantern"
      ],
      [
        36,
        27,
        "unlit-lantern"
      ],
      [
        22,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Alpine service hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 17,
          "z1": 19
        },
        "target": [
          12,
          16
        ]
      },
      {
        "name": "Empty display wing",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 19,
          "z0": 11,
          "x1": 33,
          "z1": 19
        },
        "target": [
          26,
          15
        ]
      },
      {
        "name": "Deep supply lodge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 30,
          "z0": 21,
          "x1": 39,
          "z1": 34
        },
        "target": [
          35,
          29
        ]
      },
      {
        "name": "Rear packing reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 16,
          "z0": 30,
          "x1": 28,
          "z1": 34
        },
        "target": [
          21,
          33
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
        "east pair"
      ],
      [
        "empty-animal-display",
        "storage",
        "south pair"
      ],
      [
        "storage",
        "storage",
        "west pair"
      ]
    ],
    "signature": "A winding alpine supply lodge with a deep eastern wing and westward rear packing annex; no animals spawned.",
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
        20
      ],
      [
        12,
        20
      ],
      [
        17,
        5
      ],
      [
        17,
        20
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
        22,
        20
      ],
      [
        27,
        10
      ],
      [
        27,
        20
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
        29,
        22
      ],
      [
        29,
        27
      ],
      [
        32,
        35
      ],
      [
        37,
        20
      ],
      [
        37,
        35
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
        40,
        32
      ],
      [
        15,
        32
      ],
      [
        17,
        29
      ],
      [
        17,
        35
      ],
      [
        22,
        29
      ],
      [
        22,
        35
      ],
      [
        27,
        29
      ],
      [
        27,
        35
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Saffronflint Sun-Court Bakehouse",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        11,
        5,
        30,
        16
      ],
      [
        5,
        16,
        20,
        30
      ],
      [
        24,
        16,
        39,
        27
      ],
      [
        16,
        30,
        29,
        39
      ]
    ],
    "partitions": [
      [
        "z",
        16,
        11,
        20,
        [
          15,
          16
        ]
      ],
      [
        "z",
        16,
        24,
        30,
        [
          26,
          27
        ]
      ],
      [
        "z",
        30,
        16,
        20,
        [
          17,
          18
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
        15,
        9
      ],
      [
        25,
        11
      ],
      [
        9,
        20
      ],
      [
        15,
        26
      ],
      [
        29,
        21
      ],
      [
        35,
        23
      ],
      [
        21,
        34
      ],
      [
        26,
        36
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        13,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        28,
        7,
        "bread-display",
        "pack5:087"
      ],
      [
        7,
        18,
        "food-preparation",
        "pack5:091"
      ],
      [
        17,
        27,
        "oven",
        "pack5:090"
      ],
      [
        26,
        18,
        "food-preparation",
        "pack5:091"
      ],
      [
        37,
        25,
        "storage",
        "pack4:057"
      ],
      [
        27,
        37,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        19,
        10,
        "unlit-lantern"
      ],
      [
        11,
        24,
        "unlit-lantern"
      ],
      [
        32,
        19,
        "unlit-lantern"
      ],
      [
        19,
        36,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Sunward bread hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 12,
          "z0": 6,
          "x1": 29,
          "z1": 15
        },
        "target": [
          22,
          12
        ]
      },
      {
        "name": "West oven chamber",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 6,
          "z0": 17,
          "x1": 19,
          "z1": 29
        },
        "target": [
          12,
          22
        ]
      },
      {
        "name": "East cooling gallery",
        "uses": [
          "food-preparation",
          "storage"
        ],
        "bounds": {
          "x0": 25,
          "z0": 17,
          "x1": 38,
          "z1": 26
        },
        "target": [
          32,
          22
        ]
      },
      {
        "name": "South flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 17,
          "z0": 31,
          "x1": 28,
          "z1": 38
        },
        "target": [
          23,
          34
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
        "food-preparation",
        "west pair"
      ],
      [
        "sales-floor",
        "storage",
        "east pair"
      ],
      [
        "food-preparation",
        "storage",
        "south pair"
      ]
    ],
    "signature": "A sun-court bakery divides into oven and cooling wings around an exterior recess, with an offset flour reserve.",
    "windows": [
      [
        11,
        7
      ],
      [
        11,
        12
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
        5
      ],
      [
        22,
        16
      ],
      [
        27,
        5
      ],
      [
        30,
        7
      ],
      [
        30,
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
        16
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
        20,
        17
      ],
      [
        20,
        22
      ],
      [
        20,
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
        27,
        27
      ],
      [
        32,
        16
      ],
      [
        32,
        27
      ],
      [
        37,
        16
      ],
      [
        37,
        27
      ],
      [
        39,
        17
      ],
      [
        39,
        22
      ],
      [
        16,
        32
      ],
      [
        16,
        37
      ],
      [
        17,
        39
      ],
      [
        22,
        30
      ],
      [
        22,
        39
      ],
      [
        27,
        30
      ],
      [
        27,
        39
      ],
      [
        29,
        32
      ],
      [
        29,
        37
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










export function getEn32Buildings(){return SPECS.map(build);}
