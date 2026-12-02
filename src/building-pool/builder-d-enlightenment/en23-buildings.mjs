// EN23 isolated original Roadmap 2A bakery and companion hall.
const SPECS=[
  {
    "category": "bakery",
    "biome": "temperate",
    "size": "small",
    "variation": 4,
    "title": "Hearthfinch Offset Bakehouse",
    "extents": {
      "x": 43,
      "y": 10,
      "z": 41
    },
    "parts": [
      [
        3,
        4,
        23,
        14
      ],
      [
        12,
        14,
        23,
        24
      ],
      [
        23,
        19,
        35,
        24
      ],
      [
        25,
        24,
        35,
        34
      ]
    ],
    "partitions": [
      [
        "z",
        14,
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
        19,
        24,
        [
          21,
          22
        ]
      ],
      [
        "z",
        24,
        25,
        35,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      [
        9,
        4
      ],
      [
        10,
        4
      ]
    ],
    "posts": [
      [
        7,
        8
      ],
      [
        19,
        10
      ],
      [
        15,
        18
      ],
      [
        20,
        21
      ],
      [
        28,
        22
      ],
      [
        31,
        30
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        5,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        21,
        6,
        "bread-display",
        "pack5:087"
      ],
      [
        5,
        12,
        "bread-display",
        "pack5:087"
      ],
      [
        14,
        16,
        "food-preparation",
        "pack4:059"
      ],
      [
        21,
        16,
        "food-preparation",
        "pack4:059"
      ],
      [
        33,
        21,
        "oven",
        "pack5:089"
      ],
      [
        27,
        26,
        "storage",
        "pack4:057"
      ],
      [
        33,
        32,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        6,
        "unlit-lantern"
      ],
      [
        13,
        21,
        "unlit-lantern"
      ],
      [
        31,
        23,
        "unlit-lantern"
      ],
      [
        27,
        32,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front bread counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "z0": 5,
          "x1": 22,
          "z1": 13
        },
        "target": [
          13,
          10
        ]
      },
      {
        "name": "Dough preparation wing",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 13,
          "z0": 15,
          "x1": 22,
          "z1": 23
        },
        "target": [
          17,
          20
        ]
      },
      {
        "name": "East oven bay",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 24,
          "z0": 20,
          "x1": 34,
          "z1": 23
        },
        "target": [
          27,
          21
        ]
      },
      {
        "name": "Dry flour store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 26,
          "z0": 25,
          "x1": 34,
          "z1": 33
        },
        "target": [
          30,
          29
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
        "food-preparation",
        "double portal"
      ],
      [
        "food-preparation",
        "oven",
        "double portal"
      ],
      [
        "oven",
        "storage",
        "double portal"
      ]
    ],
    "signature": "A shallow wide bread shop feeds an offset dough wing, narrow oven bay and deeper rear flour store, leaving two exterior delivery recesses.",
    "windows": [
      [
        3,
        7
      ],
      [
        3,
        12
      ],
      [
        7,
        4
      ],
      [
        7,
        14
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
        12,
        17
      ],
      [
        12,
        22
      ],
      [
        17,
        24
      ],
      [
        22,
        24
      ],
      [
        23,
        17
      ],
      [
        27,
        19
      ],
      [
        32,
        19
      ],
      [
        35,
        22
      ],
      [
        25,
        27
      ],
      [
        25,
        32
      ],
      [
        27,
        34
      ],
      [
        32,
        34
      ],
      [
        35,
        27
      ],
      [
        35,
        32
      ]
    ]
  },
  {
    "category": "pet-shop",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Sunpaw Three-Court Companion Hall",
    "extents": {
      "x": 64,
      "y": 10,
      "z": 56
    },
    "parts": [
      [
        20,
        4,
        40,
        17
      ],
      [
        5,
        17,
        55,
        26
      ],
      [
        5,
        26,
        20,
        45
      ],
      [
        40,
        26,
        55,
        43
      ],
      [
        20,
        37,
        40,
        45
      ]
    ],
    "partitions": [
      [
        "z",
        17,
        20,
        40,
        [
          29,
          30
        ]
      ],
      [
        "z",
        26,
        5,
        20,
        [
          12,
          13
        ]
      ],
      [
        "z",
        26,
        40,
        55,
        [
          47,
          48
        ]
      ],
      [
        "x",
        20,
        37,
        45,
        [
          40,
          41
        ]
      ],
      [
        "x",
        40,
        37,
        43,
        [
          40,
          41
        ]
      ]
    ],
    "entry": [
      [
        29,
        4
      ],
      [
        30,
        4
      ]
    ],
    "posts": [
      [
        24,
        8
      ],
      [
        36,
        12
      ],
      [
        10,
        21
      ],
      [
        24,
        22
      ],
      [
        36,
        22
      ],
      [
        50,
        22
      ],
      [
        9,
        31
      ],
      [
        16,
        40
      ],
      [
        44,
        31
      ],
      [
        51,
        37
      ],
      [
        26,
        40
      ],
      [
        34,
        42
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        22,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        38,
        6,
        "supply-display",
        "pack5:087"
      ],
      [
        7,
        19,
        "supply-display",
        "pack5:087"
      ],
      [
        53,
        19,
        "supply-display",
        "pack5:087"
      ],
      [
        7,
        28,
        "empty-animal-display",
        "pack4:058"
      ],
      [
        18,
        43,
        "storage",
        "pack4:057"
      ],
      [
        42,
        28,
        "empty-animal-display",
        "pack4:058"
      ],
      [
        53,
        41,
        "storage",
        "pack4:057"
      ],
      [
        22,
        39,
        "storage",
        "pack4:057"
      ],
      [
        37,
        43,
        "service-bench",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        34,
        6,
        "unlit-lantern"
      ],
      [
        30,
        24,
        "unlit-lantern"
      ],
      [
        15,
        34,
        "unlit-lantern"
      ],
      [
        48,
        35,
        "unlit-lantern"
      ],
      [
        30,
        42,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Sunlit arrival hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 21,
          "z0": 5,
          "x1": 39,
          "z1": 16
        },
        "target": [
          30,
          12
        ]
      },
      {
        "name": "Broad supply arcade",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 6,
          "z0": 18,
          "x1": 54,
          "z1": 25
        },
        "target": [
          30,
          21
        ]
      },
      {
        "name": "West empty exhibit court",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 6,
          "z0": 27,
          "x1": 19,
          "z1": 44
        },
        "target": [
          13,
          35
        ]
      },
      {
        "name": "East empty exhibit court",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 41,
          "z0": 27,
          "x1": 54,
          "z1": 42
        },
        "target": [
          47,
          35
        ]
      },
      {
        "name": "Rear supply room",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 21,
          "z0": 38,
          "x1": 39,
          "z1": 44
        },
        "target": [
          30,
          40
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
        "public-circulation",
        "double portal"
      ],
      [
        "public-circulation",
        "empty-animal-display",
        "west/east portals"
      ],
      [
        "empty-animal-display",
        "storage",
        "return portals"
      ]
    ],
    "signature": "A broad shaded supply arcade branches into unequal empty exhibit courts joined by a southern stockroom, surrounding a central open desert courtyard. No animals or gameplay are spawned.",
    "windows": [
      [
        20,
        7
      ],
      [
        20,
        12
      ],
      [
        22,
        4
      ],
      [
        27,
        4
      ],
      [
        32,
        4
      ],
      [
        37,
        4
      ],
      [
        40,
        7
      ],
      [
        40,
        12
      ],
      [
        5,
        22
      ],
      [
        7,
        17
      ],
      [
        12,
        17
      ],
      [
        17,
        17
      ],
      [
        22,
        26
      ],
      [
        27,
        26
      ],
      [
        32,
        26
      ],
      [
        37,
        26
      ],
      [
        42,
        17
      ],
      [
        47,
        17
      ],
      [
        52,
        17
      ],
      [
        55,
        22
      ],
      [
        5,
        27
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
        5,
        42
      ],
      [
        7,
        45
      ],
      [
        12,
        45
      ],
      [
        17,
        45
      ],
      [
        20,
        27
      ],
      [
        20,
        32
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
        42,
        43
      ],
      [
        47,
        43
      ],
      [
        52,
        43
      ],
      [
        55,
        27
      ],
      [
        55,
        32
      ],
      [
        55,
        37
      ],
      [
        55,
        42
      ],
      [
        22,
        37
      ],
      [
        22,
        45
      ],
      [
        27,
        37
      ],
      [
        27,
        45
      ],
      [
        32,
        37
      ],
      [
        32,
        45
      ],
      [
        37,
        37
      ],
      [
        37,
        45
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
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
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










export function getEn23Buildings(){return SPECS.map(build);}
