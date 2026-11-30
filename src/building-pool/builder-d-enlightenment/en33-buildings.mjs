// EN33 original source-only coordinate-authored shops.
const SPECS=[
  {
    "category": "general-store",
    "biome": "temperate",
    "size": "small",
    "variation": 4,
    "title": "Maplebrook Crossway Mercantile",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        16,
        5,
        30,
        18
      ],
      [
        5,
        18,
        39,
        29
      ],
      [
        8,
        29,
        19,
        38
      ],
      [
        28,
        29,
        39,
        36
      ]
    ],
    "partitions": [
      [
        "z",
        18,
        16,
        30,
        [
          22,
          23
        ]
      ],
      [
        "z",
        29,
        8,
        19,
        [
          13,
          14
        ]
      ],
      [
        "z",
        29,
        28,
        39,
        [
          33,
          34
        ]
      ]
    ],
    "entry": [
      [
        22,
        5
      ],
      [
        23,
        5
      ]
    ],
    "posts": [
      [
        19,
        10
      ],
      [
        27,
        14
      ],
      [
        9,
        22
      ],
      [
        18,
        25
      ],
      [
        28,
        23
      ],
      [
        35,
        25
      ],
      [
        11,
        34
      ],
      [
        36,
        33
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        18,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        28,
        7,
        "goods-display",
        "pack5:087"
      ],
      [
        7,
        20,
        "goods-display",
        "pack5:087"
      ],
      [
        37,
        20,
        "goods-display",
        "pack5:087"
      ],
      [
        10,
        31,
        "storage",
        "pack4:057"
      ],
      [
        17,
        36,
        "storage",
        "pack4:057"
      ],
      [
        37,
        34,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        24,
        12,
        "unlit-lantern"
      ],
      [
        14,
        23,
        "unlit-lantern"
      ],
      [
        31,
        26,
        "unlit-lantern"
      ],
      [
        16,
        33,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North service hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 17,
          "z0": 6,
          "x1": 29,
          "z1": 17
        },
        "target": [
          23,
          13
        ]
      },
      {
        "name": "Crossway display gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 6,
          "z0": 19,
          "x1": 38,
          "z1": 28
        },
        "target": [
          24,
          24
        ]
      },
      {
        "name": "West receiving store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 9,
          "z0": 30,
          "x1": 18,
          "z1": 37
        },
        "target": [
          14,
          35
        ]
      },
      {
        "name": "East reserve store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "z0": 30,
          "x1": 38,
          "z1": 35
        },
        "target": [
          33,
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
        "display-shelves",
        "central pair"
      ],
      [
        "display-shelves",
        "storage",
        "west and east pairs"
      ]
    ],
    "signature": "A broad crossway trading gallery receives a northern entrance hall and two uneven southern reserves.",
    "windows": [
      [
        16,
        7
      ],
      [
        16,
        12
      ],
      [
        16,
        17
      ],
      [
        17,
        5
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
        30,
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
        18
      ],
      [
        7,
        29
      ],
      [
        12,
        18
      ],
      [
        22,
        29
      ],
      [
        27,
        29
      ],
      [
        32,
        18
      ],
      [
        37,
        18
      ],
      [
        39,
        22
      ],
      [
        39,
        27
      ],
      [
        8,
        32
      ],
      [
        8,
        37
      ],
      [
        12,
        38
      ],
      [
        17,
        38
      ],
      [
        19,
        32
      ],
      [
        19,
        37
      ],
      [
        28,
        32
      ],
      [
        32,
        36
      ],
      [
        37,
        36
      ],
      [
        39,
        32
      ]
    ]
  },
  {
    "category": "magic-shop",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Sunshard Crescent Arcana",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        6,
        7,
        19,
        29
      ],
      [
        19,
        7,
        36,
        17
      ],
      [
        19,
        24,
        39,
        35
      ],
      [
        30,
        17,
        39,
        24
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        7,
        17,
        [
          12,
          13
        ]
      ],
      [
        "x",
        19,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "z",
        24,
        30,
        39,
        [
          33,
          34
        ]
      ]
    ],
    "entry": [
      [
        11,
        7
      ],
      [
        12,
        7
      ]
    ],
    "posts": [
      [
        10,
        12
      ],
      [
        15,
        20
      ],
      [
        10,
        25
      ],
      [
        25,
        12
      ],
      [
        33,
        13
      ],
      [
        35,
        21
      ],
      [
        26,
        29
      ],
      [
        36,
        31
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
        17,
        9,
        "arcane-display",
        "pack5:087"
      ],
      [
        22,
        9,
        "arcane-display",
        "pack5:087"
      ],
      [
        34,
        9,
        "arcane-display",
        "pack5:087"
      ],
      [
        32,
        19,
        "storage",
        "pack4:057"
      ],
      [
        37,
        22,
        "storage",
        "pack4:057"
      ],
      [
        22,
        30,
        "storage",
        "pack4:057"
      ],
      [
        37,
        33,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        13,
        18,
        "unlit-lantern"
      ],
      [
        28,
        14,
        "unlit-lantern"
      ],
      [
        36,
        18,
        "unlit-lantern"
      ],
      [
        30,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West sunward service hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 8,
          "x1": 18,
          "z1": 28
        },
        "target": [
          13,
          23
        ]
      },
      {
        "name": "North shard gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 20,
          "z0": 8,
          "x1": 35,
          "z1": 16
        },
        "target": [
          28,
          12
        ]
      },
      {
        "name": "Eastern scroll passage",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 18,
          "x1": 38,
          "z1": 23
        },
        "target": [
          35,
          22
        ]
      },
      {
        "name": "South sealed relic reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 20,
          "z0": 25,
          "x1": 38,
          "z1": 34
        },
        "target": [
          29,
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
        "arcane-display",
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
    "signature": "An asymmetric arcane crescent wraps a recessed desert court with a north gallery and deep southern archive.",
    "windows": [
      [
        6,
        12
      ],
      [
        6,
        17
      ],
      [
        6,
        22
      ],
      [
        6,
        27
      ],
      [
        7,
        7
      ],
      [
        7,
        29
      ],
      [
        12,
        29
      ],
      [
        17,
        7
      ],
      [
        17,
        29
      ],
      [
        19,
        22
      ],
      [
        22,
        7
      ],
      [
        22,
        17
      ],
      [
        27,
        7
      ],
      [
        27,
        17
      ],
      [
        32,
        7
      ],
      [
        36,
        12
      ],
      [
        19,
        32
      ],
      [
        22,
        24
      ],
      [
        22,
        35
      ],
      [
        27,
        24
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
        39,
        27
      ],
      [
        39,
        32
      ],
      [
        30,
        22
      ],
      [
        37,
        17
      ],
      [
        39,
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










export function getEn33Buildings(){return SPECS.map(build);}
