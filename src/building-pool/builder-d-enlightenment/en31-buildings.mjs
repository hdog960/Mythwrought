// EN31 original source-only coordinate-authored shops.
const SPECS=[
  {
    "category": "general-store",
    "biome": "mountain",
    "size": "small",
    "variation": 4,
    "title": "Stonebell Split-Ridge Mercantile",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        6,
        5,
        32,
        16
      ],
      [
        6,
        16,
        17,
        35
      ],
      [
        25,
        16,
        39,
        24
      ],
      [
        12,
        35,
        24,
        40
      ]
    ],
    "partitions": [
      [
        "z",
        16,
        6,
        17,
        [
          11,
          12
        ]
      ],
      [
        "z",
        16,
        25,
        32,
        [
          28,
          29
        ]
      ],
      [
        "z",
        35,
        12,
        17,
        [
          14,
          15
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
        10
      ],
      [
        20,
        12
      ],
      [
        28,
        10
      ],
      [
        10,
        22
      ],
      [
        14,
        30
      ],
      [
        30,
        20
      ],
      [
        36,
        21
      ],
      [
        21,
        37
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        8,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        30,
        7,
        "goods-display",
        "pack5:087"
      ],
      [
        8,
        19,
        "goods-display",
        "pack5:087"
      ],
      [
        15,
        26,
        "goods-display",
        "pack5:087"
      ],
      [
        27,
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
        38,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        16,
        10,
        "unlit-lantern"
      ],
      [
        23,
        9,
        "unlit-lantern"
      ],
      [
        12,
        26,
        "unlit-lantern"
      ],
      [
        33,
        22,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Ridge trading hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 6,
          "x1": 31,
          "z1": 15
        },
        "target": [
          22,
          11
        ]
      },
      {
        "name": "Long western display gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 7,
          "z0": 17,
          "x1": 16,
          "z1": 34
        },
        "target": [
          12,
          24
        ]
      },
      {
        "name": "Eastern supply annex",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 26,
          "z0": 17,
          "x1": 38,
          "z1": 23
        },
        "target": [
          33,
          20
        ]
      },
      {
        "name": "Rear reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 13,
          "z0": 36,
          "x1": 23,
          "z1": 39
        },
        "target": [
          18,
          38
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
        "west pair"
      ],
      [
        "sales-floor",
        "storage",
        "east pair"
      ],
      [
        "display-shelves",
        "storage",
        "rear pair"
      ]
    ],
    "signature": "A broad ridge-front trading hall splits into a long display gallery and shallow supply annex, with a narrow rear reserve.",
    "windows": [
      [
        6,
        7
      ],
      [
        6,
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
        32,
        7
      ],
      [
        32,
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
        6,
        32
      ],
      [
        7,
        35
      ],
      [
        17,
        17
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
        25,
        17
      ],
      [
        25,
        22
      ],
      [
        27,
        24
      ],
      [
        32,
        24
      ],
      [
        37,
        16
      ],
      [
        37,
        24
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
        12,
        37
      ],
      [
        17,
        40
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
        24,
        37
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "snow",
    "size": "small",
    "variation": 2,
    "title": "Frostmist Lantern Apothecary",
    "extents": {
      "x": 48,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        5,
        5,
        19,
        21
      ],
      [
        19,
        11,
        35,
        21
      ],
      [
        25,
        21,
        35,
        35
      ],
      [
        19,
        30,
        25,
        39
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        11,
        21,
        [
          15,
          16
        ]
      ],
      [
        "z",
        21,
        25,
        35,
        [
          29,
          30
        ]
      ],
      [
        "x",
        25,
        30,
        35,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        11,
        5
      ],
      [
        12,
        5
      ]
    ],
    "posts": [
      [
        9,
        10
      ],
      [
        15,
        17
      ],
      [
        24,
        14
      ],
      [
        32,
        17
      ],
      [
        28,
        25
      ],
      [
        32,
        32
      ],
      [
        22,
        35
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
        17,
        7,
        "potion-display",
        "pack5:087"
      ],
      [
        22,
        13,
        "alchemy-workspace",
        "pack5:091"
      ],
      [
        33,
        13,
        "potion-display",
        "pack5:087"
      ],
      [
        27,
        24,
        "alchemy-workspace",
        "pack5:091"
      ],
      [
        33,
        33,
        "storage",
        "pack4:057"
      ],
      [
        21,
        37,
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
        28,
        18,
        "unlit-lantern"
      ],
      [
        31,
        27,
        "unlit-lantern"
      ],
      [
        23,
        36,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Snowward remedy hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 18,
          "z1": 20
        },
        "target": [
          12,
          17
        ]
      },
      {
        "name": "Lantern mixing gallery",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 20,
          "z0": 12,
          "x1": 34,
          "z1": 20
        },
        "target": [
          27,
          16
        ]
      },
      {
        "name": "Cold preparation wing",
        "uses": [
          "alchemy-workspace",
          "storage"
        ],
        "bounds": {
          "x0": 26,
          "z0": 22,
          "x1": 34,
          "z1": 34
        },
        "target": [
          30,
          29
        ]
      },
      {
        "name": "Rear sealed stock",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 20,
          "z0": 31,
          "x1": 24,
          "z1": 38
        },
        "target": [
          22,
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
        "alchemy-workspace",
        "east pair"
      ],
      [
        "alchemy-workspace",
        "storage",
        "south pair"
      ],
      [
        "storage",
        "storage",
        "rear pair"
      ]
    ],
    "signature": "An offset snow apothecary follows a bent sequence of lantern-lit remedy, preparation and storage rooms.",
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
        21
      ],
      [
        12,
        21
      ],
      [
        17,
        5
      ],
      [
        17,
        21
      ],
      [
        19,
        7
      ],
      [
        22,
        11
      ],
      [
        22,
        21
      ],
      [
        27,
        11
      ],
      [
        32,
        11
      ],
      [
        35,
        12
      ],
      [
        35,
        17
      ],
      [
        25,
        22
      ],
      [
        25,
        27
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
        35,
        22
      ],
      [
        35,
        27
      ],
      [
        35,
        32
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
        22,
        30
      ],
      [
        22,
        39
      ],
      [
        25,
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










export function getEn31Buildings(){return SPECS.map(build);}
