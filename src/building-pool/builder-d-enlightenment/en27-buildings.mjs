// EN27 original source-only coordinate-authored shops.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "snow",
    "size": "small",
    "variation": 2,
    "title": "Snowlark Crosswind Animal Supply House",
    "extents": {
      "x": 44,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        12,
        4,
        23,
        33
      ],
      [
        4,
        10,
        12,
        22
      ],
      [
        23,
        18,
        36,
        28
      ],
      [
        16,
        33,
        30,
        39
      ]
    ],
    "partitions": [
      [
        "x",
        12,
        10,
        22,
        [
          15,
          16
        ]
      ],
      [
        "x",
        23,
        18,
        28,
        [
          22,
          23
        ]
      ],
      [
        "z",
        33,
        16,
        23,
        [
          19,
          20
        ]
      ]
    ],
    "entry": [
      [
        17,
        4
      ],
      [
        18,
        4
      ]
    ],
    "posts": [
      [
        15,
        8
      ],
      [
        20,
        19
      ],
      [
        16,
        28
      ],
      [
        7,
        13
      ],
      [
        9,
        20
      ],
      [
        28,
        21
      ],
      [
        33,
        25
      ],
      [
        26,
        36
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        14,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        21,
        6,
        "goods-display",
        "pack5:087"
      ],
      [
        6,
        12,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        10,
        19,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        25,
        20,
        "storage",
        "pack4:057"
      ],
      [
        34,
        26,
        "storage",
        "pack4:057"
      ],
      [
        28,
        37,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        19,
        11,
        "unlit-lantern"
      ],
      [
        7,
        17,
        "unlit-lantern"
      ],
      [
        30,
        23,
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
        "name": "Long snowward service spine",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 13,
          "z0": 5,
          "x1": 22,
          "z1": 32
        },
        "target": [
          18,
          13
        ]
      },
      {
        "name": "West empty animal-display wing",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 5,
          "z0": 11,
          "x1": 11,
          "z1": 21
        },
        "target": [
          8,
          16
        ]
      },
      {
        "name": "East supply chamber",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 24,
          "z0": 19,
          "x1": 35,
          "z1": 27
        },
        "target": [
          30,
          25
        ]
      },
      {
        "name": "Rear winter stock annex",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 17,
          "z0": 34,
          "x1": 29,
          "z1": 38
        },
        "target": [
          21,
          36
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
        "empty-animal-display",
        "west pair"
      ],
      [
        "sales-floor",
        "storage",
        "east and rear pairs"
      ]
    ],
    "signature": "A long sheltered north-south service spine, offset animal-display and stock wings and a separate rear winter annex. Empty display fixtures only; no live animals.",
    "windows": [
      [
        12,
        7
      ],
      [
        12,
        27
      ],
      [
        12,
        32
      ],
      [
        22,
        4
      ],
      [
        23,
        7
      ],
      [
        23,
        12
      ],
      [
        23,
        17
      ],
      [
        23,
        32
      ],
      [
        4,
        12
      ],
      [
        4,
        17
      ],
      [
        7,
        10
      ],
      [
        7,
        22
      ],
      [
        27,
        18
      ],
      [
        27,
        28
      ],
      [
        32,
        18
      ],
      [
        32,
        28
      ],
      [
        36,
        22
      ],
      [
        36,
        27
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
        39
      ],
      [
        27,
        33
      ],
      [
        27,
        39
      ],
      [
        30,
        37
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "temperate",
    "size": "small",
    "variation": 4,
    "title": "Mintglass Switchback Remedy House",
    "extents": {
      "x": 47,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        4,
        6,
        22,
        16
      ],
      [
        12,
        16,
        22,
        28
      ],
      [
        22,
        22,
        39,
        28
      ],
      [
        30,
        28,
        39,
        37
      ]
    ],
    "partitions": [
      [
        "z",
        16,
        12,
        22,
        [
          16,
          17
        ]
      ],
      [
        "x",
        22,
        22,
        28,
        [
          24,
          25
        ]
      ],
      [
        "z",
        28,
        30,
        39,
        [
          34,
          35
        ]
      ]
    ],
    "entry": [
      [
        9,
        6
      ],
      [
        10,
        6
      ]
    ],
    "posts": [
      [
        8,
        10
      ],
      [
        18,
        11
      ],
      [
        15,
        21
      ],
      [
        19,
        25
      ],
      [
        28,
        25
      ],
      [
        36,
        25
      ],
      [
        33,
        33
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        6,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        20,
        8,
        "goods-display",
        "pack5:087"
      ],
      [
        14,
        18,
        "alchemy-workspace",
        "pack5:091"
      ],
      [
        20,
        26,
        "goods-display",
        "pack5:087"
      ],
      [
        24,
        24,
        "goods-display",
        "pack5:087"
      ],
      [
        37,
        24,
        "storage",
        "pack4:057"
      ],
      [
        32,
        30,
        "storage",
        "pack4:057"
      ],
      [
        37,
        35,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        13,
        10,
        "unlit-lantern"
      ],
      [
        18,
        19,
        "unlit-lantern"
      ],
      [
        31,
        24,
        "unlit-lantern"
      ],
      [
        35,
        33,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front remedy sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 7,
          "x1": 21,
          "z1": 15
        },
        "target": [
          12,
          12
        ]
      },
      {
        "name": "South preparation corridor",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 13,
          "z0": 17,
          "x1": 21,
          "z1": 27
        },
        "target": [
          17,
          23
        ]
      },
      {
        "name": "East vial gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 23,
          "z0": 23,
          "x1": 38,
          "z1": 27
        },
        "target": [
          30,
          25
        ]
      },
      {
        "name": "Rear dry storage",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 31,
          "z0": 29,
          "x1": 38,
          "z1": 36
        },
        "target": [
          35,
          32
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
        "south pair"
      ],
      [
        "alchemy-workspace",
        "display-shelves",
        "east pair"
      ],
      [
        "display-shelves",
        "storage",
        "south pair"
      ]
    ],
    "signature": "A staggered remedy house with four rooms in a switchback chain, a front sales chamber and rear dry store. No potion crafting runtime.",
    "windows": [
      [
        4,
        7
      ],
      [
        4,
        12
      ],
      [
        7,
        6
      ],
      [
        7,
        16
      ],
      [
        12,
        6
      ],
      [
        17,
        6
      ],
      [
        22,
        7
      ],
      [
        22,
        12
      ],
      [
        12,
        17
      ],
      [
        12,
        22
      ],
      [
        12,
        27
      ],
      [
        17,
        28
      ],
      [
        22,
        17
      ],
      [
        22,
        28
      ],
      [
        27,
        22
      ],
      [
        27,
        28
      ],
      [
        32,
        22
      ],
      [
        37,
        22
      ],
      [
        39,
        27
      ],
      [
        30,
        32
      ],
      [
        32,
        37
      ],
      [
        37,
        37
      ],
      [
        39,
        32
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










export function getEn27Buildings(){return SPECS.map(build);}
