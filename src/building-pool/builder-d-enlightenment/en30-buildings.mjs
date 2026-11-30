// EN30 original source-only coordinate-authored shops.
const SPECS=[
  {
    "category": "bakery",
    "biome": "mountain",
    "size": "small",
    "variation": 4,
    "title": "Cragloaf Three-Terrace Bakehouse",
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
        20
      ],
      [
        19,
        10,
        33,
        20
      ],
      [
        23,
        20,
        33,
        36
      ],
      [
        8,
        27,
        23,
        36
      ]
    ],
    "partitions": [
      [
        "x",
        19,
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
        23,
        33,
        [
          27,
          28
        ]
      ],
      [
        "x",
        23,
        27,
        36,
        [
          30,
          31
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
        8,
        10
      ],
      [
        15,
        17
      ],
      [
        23,
        13
      ],
      [
        30,
        17
      ],
      [
        27,
        25
      ],
      [
        30,
        32
      ],
      [
        13,
        31
      ],
      [
        18,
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
        17,
        7,
        "bread-display",
        "pack5:087"
      ],
      [
        21,
        12,
        "food-preparation",
        "pack5:091"
      ],
      [
        31,
        12,
        "oven",
        "pack5:090"
      ],
      [
        25,
        24,
        "food-preparation",
        "pack5:091"
      ],
      [
        31,
        34,
        "storage",
        "pack4:057"
      ],
      [
        10,
        29,
        "storage",
        "pack4:057"
      ],
      [
        20,
        34,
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
        30,
        27,
        "unlit-lantern"
      ],
      [
        16,
        29,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Mountain bread hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 18,
          "z1": 19
        },
        "target": [
          12,
          16
        ]
      },
      {
        "name": "East oven and preparation chamber",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 20,
          "z0": 11,
          "x1": 32,
          "z1": 19
        },
        "target": [
          26,
          15
        ]
      },
      {
        "name": "Long cooling and preparation wing",
        "uses": [
          "food-preparation",
          "storage"
        ],
        "bounds": {
          "x0": 24,
          "z0": 21,
          "x1": 32,
          "z1": 35
        },
        "target": [
          28,
          29
        ]
      },
      {
        "name": "West flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 9,
          "z0": 28,
          "x1": 22,
          "z1": 35
        },
        "target": [
          16,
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
        "food-preparation",
        "east pair"
      ],
      [
        "food-preparation",
        "storage",
        "south pair"
      ],
      [
        "storage",
        "storage",
        "west pair"
      ]
    ],
    "signature": "A staggered four-room mountain bakery follows an eastward oven terrace, deep cooling wing and west flour reserve. Source-only food preparation.",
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
        19,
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
        32,
        10
      ],
      [
        33,
        12
      ],
      [
        33,
        17
      ],
      [
        23,
        22
      ],
      [
        27,
        36
      ],
      [
        32,
        36
      ],
      [
        33,
        22
      ],
      [
        33,
        27
      ],
      [
        33,
        32
      ],
      [
        8,
        32
      ],
      [
        12,
        27
      ],
      [
        12,
        36
      ],
      [
        17,
        27
      ],
      [
        17,
        36
      ],
      [
        22,
        27
      ],
      [
        22,
        36
      ]
    ]
  },
  {
    "category": "bank",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 1,
    "title": "Willowseal Twin-Court Treasury",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 46
    },
    "parts": [
      [
        12,
        5,
        29,
        15
      ],
      [
        5,
        15,
        19,
        29
      ],
      [
        22,
        15,
        36,
        25
      ],
      [
        16,
        29,
        28,
        39
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        12,
        19,
        [
          15,
          16
        ]
      ],
      [
        "z",
        15,
        22,
        29,
        [
          25,
          26
        ]
      ],
      [
        "z",
        29,
        16,
        19,
        [
          17,
          18
        ]
      ]
    ],
    "entry": [
      [
        20,
        5
      ],
      [
        21,
        5
      ]
    ],
    "posts": [
      [
        16,
        9
      ],
      [
        25,
        10
      ],
      [
        8,
        20
      ],
      [
        15,
        25
      ],
      [
        27,
        20
      ],
      [
        33,
        22
      ],
      [
        20,
        33
      ],
      [
        25,
        36
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        14,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        27,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        7,
        17,
        "administrative-workspace",
        "pack5:091"
      ],
      [
        13,
        27,
        "records-storage",
        "pack4:057"
      ],
      [
        24,
        17,
        "vault-storage",
        "pack4:057"
      ],
      [
        34,
        23,
        "vault-storage",
        "pack4:057"
      ],
      [
        26,
        37,
        "reserve-storage",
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
        10,
        24,
        "unlit-lantern"
      ],
      [
        30,
        19,
        "unlit-lantern"
      ],
      [
        18,
        36,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Willow public exchange",
        "uses": [
          "public-hall"
        ],
        "bounds": {
          "x0": 13,
          "z0": 6,
          "x1": 28,
          "z1": 14
        },
        "target": [
          23,
          12
        ]
      },
      {
        "name": "Western records office",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 6,
          "z0": 16,
          "x1": 18,
          "z1": 28
        },
        "target": [
          12,
          22
        ]
      },
      {
        "name": "Eastern reserve vault",
        "uses": [
          "vault"
        ],
        "bounds": {
          "x0": 23,
          "z0": 16,
          "x1": 35,
          "z1": 24
        },
        "target": [
          29,
          21
        ]
      },
      {
        "name": "Southern archive",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 17,
          "z0": 30,
          "x1": 27,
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
        "public-hall",
        "double entry"
      ],
      [
        "public-hall",
        "administrative-office",
        "west pair"
      ],
      [
        "public-hall",
        "vault",
        "east pair"
      ],
      [
        "administrative-office",
        "administrative-office",
        "south pair"
      ]
    ],
    "signature": "A high-forest treasury with offset wings around open exterior courtyards and a deep southern archive, no runtime vault behavior.",
    "windows": [
      [
        12,
        7
      ],
      [
        12,
        12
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
        29,
        7
      ],
      [
        29,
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
        15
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
        19,
        17
      ],
      [
        19,
        22
      ],
      [
        19,
        27
      ],
      [
        22,
        17
      ],
      [
        22,
        22
      ],
      [
        27,
        25
      ],
      [
        32,
        15
      ],
      [
        32,
        25
      ],
      [
        36,
        17
      ],
      [
        36,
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
        29
      ],
      [
        22,
        39
      ],
      [
        27,
        29
      ],
      [
        27,
        39
      ],
      [
        28,
        32
      ],
      [
        28,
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










export function getEn30Buildings(){return SPECS.map(build);}
