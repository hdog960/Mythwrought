// EN29 original source-only coordinate-authored shops.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "snow",
    "size": "small",
    "variation": 2,
    "title": "Rimequill Twin Lantern Arcana",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        15,
        4,
        29,
        18
      ],
      [
        5,
        18,
        37,
        29
      ],
      [
        9,
        29,
        21,
        38
      ],
      [
        28,
        29,
        37,
        35
      ]
    ],
    "partitions": [
      [
        "z",
        18,
        15,
        29,
        [
          21,
          22
        ]
      ],
      [
        "z",
        29,
        9,
        21,
        [
          15,
          16
        ]
      ],
      [
        "z",
        29,
        28,
        37,
        [
          31,
          32
        ]
      ]
    ],
    "entry": [
      [
        21,
        4
      ],
      [
        22,
        4
      ]
    ],
    "posts": [
      [
        18,
        9
      ],
      [
        26,
        13
      ],
      [
        9,
        23
      ],
      [
        17,
        25
      ],
      [
        26,
        23
      ],
      [
        33,
        25
      ],
      [
        12,
        34
      ],
      [
        34,
        32
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        17,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        27,
        7,
        "arcane-display",
        "pack5:087"
      ],
      [
        7,
        20,
        "arcane-display",
        "pack5:087"
      ],
      [
        35,
        20,
        "arcane-display",
        "pack5:087"
      ],
      [
        11,
        31,
        "storage",
        "pack4:057"
      ],
      [
        19,
        36,
        "storage",
        "pack4:057"
      ],
      [
        35,
        33,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        24,
        10,
        "unlit-lantern"
      ],
      [
        12,
        26,
        "unlit-lantern"
      ],
      [
        30,
        26,
        "unlit-lantern"
      ],
      [
        17,
        34,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North lantern service hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 16,
          "z0": 5,
          "x1": 28,
          "z1": 17
        },
        "target": [
          22,
          12
        ]
      },
      {
        "name": "Crosswise arcane gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 6,
          "z0": 19,
          "x1": 36,
          "z1": 28
        },
        "target": [
          23,
          24
        ]
      },
      {
        "name": "Southwest scroll store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 10,
          "z0": 30,
          "x1": 20,
          "z1": 37
        },
        "target": [
          16,
          33
        ]
      },
      {
        "name": "Southeast sealed stock",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "z0": 30,
          "x1": 36,
          "z1": 34
        },
        "target": [
          31,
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
        "arcane-display",
        "central pair"
      ],
      [
        "arcane-display",
        "storage",
        "west and east pairs"
      ]
    ],
    "signature": "A tall northern lantern hall opens into a broad transverse arcane gallery with two uneven southern storage wings.",
    "windows": [
      [
        15,
        7
      ],
      [
        15,
        12
      ],
      [
        15,
        17
      ],
      [
        17,
        4
      ],
      [
        27,
        4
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
        29,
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
        22
      ],
      [
        37,
        27
      ],
      [
        9,
        32
      ],
      [
        9,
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
        21,
        32
      ],
      [
        21,
        37
      ],
      [
        28,
        32
      ],
      [
        32,
        35
      ],
      [
        37,
        32
      ]
    ]
  },
  {
    "category": "general-store",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 5,
    "title": "Fernbell Bent Bough Trading House",
    "extents": {
      "x": 48,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        4,
        5,
        17,
        24
      ],
      [
        17,
        12,
        30,
        24
      ],
      [
        24,
        24,
        40,
        34
      ],
      [
        36,
        34,
        40,
        40
      ]
    ],
    "partitions": [
      [
        "x",
        17,
        12,
        24,
        [
          17,
          18
        ]
      ],
      [
        "z",
        24,
        24,
        30,
        [
          26,
          27
        ]
      ],
      [
        "z",
        34,
        36,
        40,
        [
          37,
          38
        ]
      ]
    ],
    "entry": [
      [
        9,
        5
      ],
      [
        10,
        5
      ]
    ],
    "posts": [
      [
        8,
        10
      ],
      [
        13,
        19
      ],
      [
        21,
        15
      ],
      [
        27,
        20
      ],
      [
        28,
        29
      ],
      [
        35,
        28
      ],
      [
        38,
        37
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        6,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        15,
        7,
        "goods-display",
        "pack5:087"
      ],
      [
        19,
        14,
        "goods-display",
        "pack5:087"
      ],
      [
        28,
        14,
        "goods-display",
        "pack5:087"
      ],
      [
        26,
        27,
        "storage",
        "pack4:057"
      ],
      [
        38,
        27,
        "storage",
        "pack4:057"
      ],
      [
        37,
        38,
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
        22,
        21,
        "unlit-lantern"
      ],
      [
        33,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West bough service hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 6,
          "x1": 16,
          "z1": 23
        },
        "target": [
          10,
          17
        ]
      },
      {
        "name": "Bent display gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 18,
          "z0": 13,
          "x1": 29,
          "z1": 23
        },
        "target": [
          23,
          18
        ]
      },
      {
        "name": "South supply wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 25,
          "z0": 25,
          "x1": 39,
          "z1": 33
        },
        "target": [
          33,
          29
        ]
      },
      {
        "name": "Narrow rear reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 37,
          "z0": 35,
          "x1": 39,
          "z1": 39
        },
        "target": [
          38,
          36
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
        "east pair"
      ],
      [
        "display-shelves",
        "storage",
        "south pair"
      ],
      [
        "storage",
        "storage",
        "rear pair"
      ]
    ],
    "signature": "A bent trading wing curves around two recessed exterior courts, ending in a narrow rear reserve.",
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
        4,
        17
      ],
      [
        4,
        22
      ],
      [
        7,
        5
      ],
      [
        7,
        24
      ],
      [
        12,
        5
      ],
      [
        12,
        24
      ],
      [
        17,
        7
      ],
      [
        17,
        24
      ],
      [
        22,
        12
      ],
      [
        22,
        24
      ],
      [
        27,
        12
      ],
      [
        30,
        17
      ],
      [
        30,
        22
      ],
      [
        24,
        27
      ],
      [
        24,
        32
      ],
      [
        27,
        34
      ],
      [
        32,
        24
      ],
      [
        32,
        34
      ],
      [
        37,
        24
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
        36,
        37
      ],
      [
        37,
        40
      ],
      [
        40,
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










export function getEn29Buildings(){return SPECS.map(build);}
