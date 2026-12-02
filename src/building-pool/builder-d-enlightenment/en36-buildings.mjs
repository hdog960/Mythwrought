// EN36 original coordinate-authored commerce candidates; no world placement.
const SPECS=[
  {
    "category": "potion-shop",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 1,
    "title": "Mossspring Forked Alchemical Lodge",
    "extents": {
      "x": 51,
      "y": 10,
      "z": 51
    },
    "parts": [
      [
        19,
        3,
        30,
        16
      ],
      [
        12,
        16,
        36,
        26
      ],
      [
        3,
        21,
        12,
        40
      ],
      [
        36,
        18,
        47,
        33
      ],
      [
        20,
        26,
        29,
        46
      ]
    ],
    "partitions": [
      [
        "z",
        16,
        19,
        30,
        [
          24,
          25
        ]
      ],
      [
        "x",
        12,
        21,
        26,
        [
          23,
          24
        ]
      ],
      [
        "x",
        36,
        18,
        26,
        [
          21,
          22
        ]
      ],
      [
        "z",
        26,
        20,
        29,
        [
          24,
          25
        ]
      ]
    ],
    "entry": [
      [
        24,
        3
      ],
      [
        25,
        3
      ]
    ],
    "posts": [
      [
        22,
        9
      ],
      [
        28,
        12
      ],
      [
        17,
        20
      ],
      [
        32,
        22
      ],
      [
        7,
        28
      ],
      [
        9,
        35
      ],
      [
        41,
        23
      ],
      [
        44,
        29
      ],
      [
        23,
        33
      ],
      [
        27,
        40
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        21,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        28,
        6,
        "potion-display",
        "pack5:087"
      ],
      [
        15,
        18,
        "potion-display",
        "pack5:087"
      ],
      [
        33,
        18,
        "potion-display",
        "pack5:087"
      ],
      [
        5,
        25,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        10,
        37,
        "storage",
        "pack4:057"
      ],
      [
        45,
        20,
        "storage",
        "pack4:057"
      ],
      [
        39,
        31,
        "storage",
        "pack4:057"
      ],
      [
        22,
        29,
        "storage",
        "pack4:057"
      ],
      [
        27,
        44,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        26,
        11,
        "unlit-lantern"
      ],
      [
        26,
        21,
        "unlit-lantern"
      ],
      [
        8,
        32,
        "unlit-lantern"
      ],
      [
        42,
        27,
        "unlit-lantern"
      ],
      [
        25,
        37,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northern customer lodge",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 20,
          "z0": 4,
          "x1": 29,
          "z1": 15
        },
        "target": [
          25,
          10
        ]
      },
      {
        "name": "Central botanical display",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 13,
          "z0": 17,
          "x1": 35,
          "z1": 25
        },
        "target": [
          25,
          20
        ]
      },
      {
        "name": "Western laboratory",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 4,
          "z0": 22,
          "x1": 11,
          "z1": 39
        },
        "target": [
          8,
          30
        ]
      },
      {
        "name": "Eastern supply wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 37,
          "z0": 19,
          "x1": 46,
          "z1": 32
        },
        "target": [
          42,
          25
        ]
      },
      {
        "name": "Southern narrow vault",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 21,
          "z0": 27,
          "x1": 28,
          "z1": 45
        },
        "target": [
          25,
          35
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
        "alchemy-workspace",
        "west pair"
      ],
      [
        "sales-floor",
        "storage",
        "east and south pairs"
      ]
    ],
    "signature": "A narrow north stem feeds an offset three-pronged lodge, with extended southern vault and asymmetric laboratory and supply wings.",
    "windows": [
      [
        19,
        6
      ],
      [
        19,
        12
      ],
      [
        30,
        6
      ],
      [
        30,
        12
      ],
      [
        21,
        3
      ],
      [
        28,
        3
      ],
      [
        15,
        16
      ],
      [
        33,
        16
      ],
      [
        12,
        18
      ],
      [
        16,
        26
      ],
      [
        32,
        26
      ],
      [
        3,
        25
      ],
      [
        3,
        31
      ],
      [
        3,
        37
      ],
      [
        6,
        21
      ],
      [
        9,
        21
      ],
      [
        12,
        30
      ],
      [
        12,
        36
      ],
      [
        6,
        40
      ],
      [
        9,
        40
      ],
      [
        39,
        18
      ],
      [
        44,
        18
      ],
      [
        47,
        21
      ],
      [
        47,
        27
      ],
      [
        47,
        31
      ],
      [
        39,
        33
      ],
      [
        44,
        33
      ],
      [
        36,
        30
      ],
      [
        20,
        30
      ],
      [
        20,
        36
      ],
      [
        20,
        42
      ],
      [
        29,
        30
      ],
      [
        29,
        36
      ],
      [
        29,
        42
      ],
      [
        23,
        46
      ],
      [
        27,
        46
      ]
    ]
  },
  {
    "category": "general-store",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Oakharbor Longspan Trade Court",
    "extents": {
      "x": 77,
      "y": 12,
      "z": 65
    },
    "parts": [
      [
        5,
        8,
        22,
        31
      ],
      [
        22,
        17,
        52,
        31
      ],
      [
        52,
        5,
        69,
        31
      ],
      [
        10,
        31,
        22,
        54
      ],
      [
        52,
        31,
        64,
        57
      ],
      [
        32,
        31,
        42,
        42
      ]
    ],
    "partitions": [
      [
        "x",
        22,
        17,
        31,
        [
          23,
          24
        ]
      ],
      [
        "x",
        52,
        17,
        31,
        [
          24,
          25
        ]
      ],
      [
        "z",
        31,
        10,
        22,
        [
          15,
          16
        ]
      ],
      [
        "z",
        31,
        52,
        64,
        [
          58,
          59
        ]
      ],
      [
        "z",
        31,
        32,
        42,
        [
          36,
          37
        ]
      ]
    ],
    "entry": [
      [
        12,
        8
      ],
      [
        13,
        8
      ]
    ],
    "posts": [
      [
        9,
        13
      ],
      [
        18,
        15
      ],
      [
        10,
        25
      ],
      [
        19,
        27
      ],
      [
        28,
        21
      ],
      [
        37,
        23
      ],
      [
        46,
        26
      ],
      [
        56,
        10
      ],
      [
        65,
        13
      ],
      [
        56,
        25
      ],
      [
        64,
        27
      ],
      [
        14,
        38
      ],
      [
        18,
        47
      ],
      [
        56,
        39
      ],
      [
        60,
        50
      ],
      [
        35,
        35
      ],
      [
        39,
        39
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        8,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        20,
        10,
        "goods-display",
        "pack5:087"
      ],
      [
        25,
        19,
        "goods-display",
        "pack5:087"
      ],
      [
        49,
        19,
        "goods-display",
        "pack5:087"
      ],
      [
        55,
        7,
        "goods-display",
        "pack5:087"
      ],
      [
        67,
        7,
        "goods-display",
        "pack5:087"
      ],
      [
        12,
        34,
        "storage",
        "pack4:057"
      ],
      [
        20,
        52,
        "storage",
        "pack4:057"
      ],
      [
        54,
        34,
        "storage",
        "pack4:057"
      ],
      [
        62,
        55,
        "storage",
        "pack4:057"
      ],
      [
        34,
        33,
        "storage",
        "pack4:057"
      ],
      [
        40,
        40,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        19,
        "unlit-lantern"
      ],
      [
        33,
        24,
        "unlit-lantern"
      ],
      [
        43,
        23,
        "unlit-lantern"
      ],
      [
        60,
        17,
        "unlit-lantern"
      ],
      [
        16,
        44,
        "unlit-lantern"
      ],
      [
        59,
        45,
        "unlit-lantern"
      ],
      [
        37,
        37,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West receiving and service hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 9,
          "x1": 21,
          "z1": 30
        },
        "target": [
          14,
          20
        ]
      },
      {
        "name": "Longspan trading gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 23,
          "z0": 18,
          "x1": 51,
          "z1": 30
        },
        "target": [
          37,
          25
        ]
      },
      {
        "name": "East exhibition hall",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 53,
          "z0": 6,
          "x1": 68,
          "z1": 30
        },
        "target": [
          61,
          20
        ]
      },
      {
        "name": "West stock wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 11,
          "z0": 32,
          "x1": 21,
          "z1": 53
        },
        "target": [
          16,
          45
        ]
      },
      {
        "name": "East stock wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 53,
          "z0": 32,
          "x1": 63,
          "z1": 56
        },
        "target": [
          58,
          46
        ]
      },
      {
        "name": "Central records annex",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 33,
          "z0": 32,
          "x1": 41,
          "z1": 41
        },
        "target": [
          37,
          38
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north pair"
      ],
      [
        "sales-floor",
        "display-shelves",
        "west gallery pair"
      ],
      [
        "display-shelves",
        "display-shelves",
        "east gallery pair"
      ],
      [
        "sales-floor",
        "storage",
        "west stock pair"
      ],
      [
        "display-shelves",
        "storage",
        "east and records pairs"
      ]
    ],
    "signature": "A long east-west exchange joins two unequal tall entrance halls and three south-facing stock fingers around two open courts.",
    "windows": [
      [
        5,
        12
      ],
      [
        5,
        18
      ],
      [
        5,
        24
      ],
      [
        5,
        29
      ],
      [
        8,
        8
      ],
      [
        18,
        8
      ],
      [
        22,
        11
      ],
      [
        22,
        14
      ],
      [
        26,
        17
      ],
      [
        32,
        17
      ],
      [
        38,
        17
      ],
      [
        44,
        17
      ],
      [
        49,
        17
      ],
      [
        26,
        31
      ],
      [
        30,
        31
      ],
      [
        45,
        31
      ],
      [
        49,
        31
      ],
      [
        52,
        9
      ],
      [
        52,
        14
      ],
      [
        55,
        5
      ],
      [
        61,
        5
      ],
      [
        66,
        5
      ],
      [
        69,
        9
      ],
      [
        69,
        15
      ],
      [
        69,
        21
      ],
      [
        69,
        27
      ],
      [
        67,
        31
      ],
      [
        10,
        35
      ],
      [
        10,
        41
      ],
      [
        10,
        47
      ],
      [
        10,
        51
      ],
      [
        13,
        54
      ],
      [
        19,
        54
      ],
      [
        22,
        35
      ],
      [
        22,
        41
      ],
      [
        22,
        47
      ],
      [
        22,
        51
      ],
      [
        52,
        35
      ],
      [
        52,
        41
      ],
      [
        52,
        47
      ],
      [
        52,
        54
      ],
      [
        55,
        57
      ],
      [
        61,
        57
      ],
      [
        64,
        35
      ],
      [
        64,
        41
      ],
      [
        64,
        47
      ],
      [
        64,
        54
      ],
      [
        32,
        34
      ],
      [
        32,
        38
      ],
      [
        35,
        42
      ],
      [
        39,
        42
      ],
      [
        42,
        34
      ],
      [
        42,
        38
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
export function getEn36Buildings(){return SPECS.map(build);}
