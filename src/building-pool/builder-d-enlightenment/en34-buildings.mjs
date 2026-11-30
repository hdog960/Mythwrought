// EN34: two distinct coordinate-authored original D commercial plans. Source-only.
// Construction compiler retained from EN33; all EN34 plans and coordinates are independent.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "temperate",
    "size": "small",
    "variation": 4,
    "title": "Brambletail Three-Wing Companion Supply",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        6,
        5,
        18,
        34
      ],
      [
        18,
        8,
        33,
        18
      ],
      [
        18,
        22,
        29,
        29
      ],
      [
        12,
        34,
        28,
        40
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        8,
        18,
        [
          12,
          13
        ]
      ],
      [
        "x",
        18,
        22,
        29,
        [
          25,
          26
        ]
      ],
      [
        "z",
        34,
        12,
        18,
        [
          14,
          15
        ]
      ]
    ],
    "entry": [
      [
        12,
        5
      ],
      [
        13,
        5
      ]
    ],
    "posts": [
      [
        10,
        13
      ],
      [
        15,
        20
      ],
      [
        10,
        29
      ],
      [
        24,
        13
      ],
      [
        30,
        14
      ],
      [
        23,
        26
      ],
      [
        18,
        37
      ],
      [
        24,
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
        15,
        7,
        "supply-display",
        "pack5:087"
      ],
      [
        22,
        10,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        30,
        16,
        "storage",
        "pack4:057"
      ],
      [
        22,
        24,
        "supply-display",
        "pack5:087"
      ],
      [
        27,
        28,
        "storage",
        "pack4:057"
      ],
      [
        14,
        36,
        "storage",
        "pack4:057"
      ],
      [
        26,
        38,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        13,
        17,
        "unlit-lantern"
      ],
      [
        26,
        15,
        "unlit-lantern"
      ],
      [
        26,
        27,
        "unlit-lantern"
      ],
      [
        21,
        36,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long companion supply hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 6,
          "x1": 17,
          "z1": 33
        },
        "target": [
          12,
          22
        ]
      },
      {
        "name": "North empty display wing",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 19,
          "z0": 9,
          "x1": 32,
          "z1": 17
        },
        "target": [
          26,
          11
        ]
      },
      {
        "name": "East equipment wing",
        "uses": [
          "empty-animal-display",
          "storage"
        ],
        "bounds": {
          "x0": 19,
          "z0": 23,
          "x1": 28,
          "z1": 28
        },
        "target": [
          25,
          24
        ]
      },
      {
        "name": "South stock annex",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 13,
          "z0": 35,
          "x1": 27,
          "z1": 39
        },
        "target": [
          20,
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
        "empty-animal-display",
        "two eastern pairs"
      ],
      [
        "sales-floor",
        "storage",
        "southern pair"
      ]
    ],
    "signature": "A long narrow west spine gives access to two staggered eastern supply wings and a low southern stock annex; no live animals.",
    "windows": [
      [
        6,
        7
      ],
      [
        6,
        15
      ],
      [
        6,
        20
      ],
      [
        6,
        25
      ],
      [
        6,
        30
      ],
      [
        18,
        6
      ],
      [
        18,
        20
      ],
      [
        18,
        31
      ],
      [
        18,
        33
      ],
      [
        8,
        5
      ],
      [
        16,
        5
      ],
      [
        7,
        34
      ],
      [
        10,
        34
      ],
      [
        22,
        8
      ],
      [
        27,
        8
      ],
      [
        31,
        8
      ],
      [
        22,
        18
      ],
      [
        27,
        18
      ],
      [
        31,
        18
      ],
      [
        33,
        10
      ],
      [
        33,
        15
      ],
      [
        22,
        22
      ],
      [
        26,
        22
      ],
      [
        22,
        29
      ],
      [
        26,
        29
      ],
      [
        29,
        24
      ],
      [
        29,
        27
      ],
      [
        12,
        36
      ],
      [
        12,
        38
      ],
      [
        28,
        36
      ],
      [
        28,
        38
      ],
      [
        15,
        40
      ],
      [
        20,
        40
      ],
      [
        25,
        40
      ],
      [
        22,
        34
      ],
      [
        25,
        34
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "mountain",
    "size": "small",
    "variation": 4,
    "title": "Slatebloom Three-Terrace Apothecary",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 47
    },
    "parts": [
      [
        8,
        22,
        38,
        33
      ],
      [
        9,
        5,
        20,
        22
      ],
      [
        28,
        11,
        37,
        22
      ],
      [
        22,
        33,
        35,
        42
      ]
    ],
    "partitions": [
      [
        "z",
        22,
        9,
        20,
        [
          14,
          15
        ]
      ],
      [
        "z",
        22,
        28,
        37,
        [
          32,
          33
        ]
      ],
      [
        "z",
        33,
        22,
        35,
        [
          27,
          28
        ]
      ]
    ],
    "entry": [
      [
        13,
        5
      ],
      [
        14,
        5
      ]
    ],
    "posts": [
      [
        13,
        10
      ],
      [
        16,
        17
      ],
      [
        12,
        27
      ],
      [
        21,
        26
      ],
      [
        32,
        27
      ],
      [
        32,
        15
      ],
      [
        26,
        38
      ],
      [
        32,
        39
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        11,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        7,
        "potion-display",
        "pack5:087"
      ],
      [
        30,
        13,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        35,
        19,
        "storage",
        "pack4:057"
      ],
      [
        10,
        24,
        "storage",
        "pack4:057"
      ],
      [
        36,
        24,
        "potion-display",
        "pack5:087"
      ],
      [
        24,
        35,
        "storage",
        "pack4:057"
      ],
      [
        33,
        41,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        12,
        "unlit-lantern"
      ],
      [
        34,
        17,
        "unlit-lantern"
      ],
      [
        24,
        28,
        "unlit-lantern"
      ],
      [
        29,
        40,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Upper approach shop",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 10,
          "z0": 6,
          "x1": 19,
          "z1": 21
        },
        "target": [
          15,
          15
        ]
      },
      {
        "name": "Northeast alchemy room",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 29,
          "z0": 12,
          "x1": 36,
          "z1": 21
        },
        "target": [
          34,
          19
        ]
      },
      {
        "name": "Long slate exchange",
        "uses": [
          "sales-floor",
          "storage"
        ],
        "bounds": {
          "x0": 9,
          "z0": 23,
          "x1": 37,
          "z1": 32
        },
        "target": [
          23,
          29
        ]
      },
      {
        "name": "Lower sealed stores",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 23,
          "z0": 34,
          "x1": 34,
          "z1": 41
        },
        "target": [
          29,
          37
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "northern double entry"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "northeast pair"
      ],
      [
        "sales-floor",
        "storage",
        "southern pair"
      ]
    ],
    "signature": "A long low exchange connects two unequally deep northern terraces with a southern stock wing; the apothecary is a source-only room.",
    "windows": [
      [
        9,
        8
      ],
      [
        9,
        13
      ],
      [
        9,
        18
      ],
      [
        20,
        8
      ],
      [
        20,
        13
      ],
      [
        20,
        18
      ],
      [
        10,
        5
      ],
      [
        18,
        5
      ],
      [
        8,
        25
      ],
      [
        8,
        30
      ],
      [
        38,
        25
      ],
      [
        38,
        30
      ],
      [
        23,
        22
      ],
      [
        26,
        22
      ],
      [
        11,
        33
      ],
      [
        16,
        33
      ],
      [
        20,
        33
      ],
      [
        37,
        33
      ],
      [
        28,
        13
      ],
      [
        28,
        17
      ],
      [
        28,
        20
      ],
      [
        37,
        13
      ],
      [
        37,
        17
      ],
      [
        37,
        20
      ],
      [
        31,
        11
      ],
      [
        35,
        11
      ],
      [
        22,
        36
      ],
      [
        22,
        39
      ],
      [
        35,
        36
      ],
      [
        35,
        39
      ],
      [
        25,
        42
      ],
      [
        30,
        42
      ],
      [
        33,
        42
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
export function getEn34Buildings(){return SPECS.map(build);}
