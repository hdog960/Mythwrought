// Builder A S06: same-ID Sunquill repair successor and one independent original; inherited S05 coordinate compiler.
const SPECS=[
  {
    "category": "bookshop",
    "biome": "desert",
    "size": "small",
    "variation": 4,
    "title": "Sunquill Forked Archive — Twin Lantern Galleries",
    "extents": {
      "x": 43,
      "y": 10,
      "z": 26
    },
    "parts": [
      [
        2,
        3,
        12,
        11
      ],
      [
        13,
        7,
        18,
        10
      ],
      [
        19,
        3,
        28,
        21
      ],
      [
        29,
        15,
        34,
        18
      ],
      [
        35,
        12,
        40,
        23
      ]
    ],
    "partitions": [
      [
        "x",
        12,
        7,
        10,
        [
          8,
          9
        ]
      ],
      [
        "x",
        19,
        7,
        10,
        [
          8,
          9
        ]
      ],
      [
        "x",
        28,
        15,
        18,
        [
          16,
          17
        ]
      ],
      [
        "x",
        35,
        15,
        18,
        [
          16,
          17
        ]
      ],
      [
        "z",
        12,
        20,
        27,
        [
          23,
          24
        ]
      ]
    ],
    "entry": [
      [
        2,
        7
      ],
      [
        2,
        8
      ]
    ],
    "windows": [
      [
        4,
        3
      ],
      [
        10,
        3
      ],
      [
        5,
        11
      ],
      [
        10,
        11
      ],
      [
        19,
        5
      ],
      [
        24,
        3
      ],
      [
        28,
        6
      ],
      [
        19,
        17
      ],
      [
        23,
        21
      ],
      [
        27,
        21
      ],
      [
        35,
        13
      ],
      [
        40,
        15
      ],
      [
        38,
        23
      ]
    ],
    "posts": [
      [
        6,
        5
      ],
      [
        10,
        9
      ],
      [
        22,
        6
      ],
      [
        26,
        9
      ],
      [
        22,
        16
      ],
      [
        26,
        19
      ],
      [
        37,
        14
      ],
      [
        38,
        21
      ]
    ],
    "ridge": [
      [
        4,
        6,
        10,
        6
      ],
      [
        21,
        5,
        26,
        5
      ],
      [
        24,
        7,
        24,
        19
      ],
      [
        37,
        16,
        37,
        21
      ]
    ],
    "fixtures": [
      [
        5,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        9,
        5,
        "book-display",
        "pack5:087"
      ],
      [
        21,
        8,
        "book-stack",
        "pack5:087"
      ],
      [
        26,
        14,
        "reading-table",
        "pack4:059"
      ],
      [
        22,
        19,
        "reading-bench",
        "pack4:058"
      ],
      [
        38,
        19,
        "archive-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        9,
        "unlit-lantern"
      ],
      [
        26,
        17,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West sales pavilion",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 3,
          "x1": 11,
          "z0": 4,
          "z1": 10
        },
        "target": [
          7,
          7
        ]
      },
      {
        "name": "Central north book gallery",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 20,
          "x1": 27,
          "z0": 4,
          "z1": 11
        },
        "target": [
          24,
          8
        ]
      },
      {
        "name": "Central south reading gallery",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 20,
          "x1": 27,
          "z0": 13,
          "z1": 20
        },
        "target": [
          24,
          16
        ]
      },
      {
        "name": "Offset eastern archive",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 36,
          "x1": 39,
          "z0": 13,
          "z1": 22
        },
        "target": [
          37,
          18
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west double doorway"
      ],
      [
        "sales-floor",
        "bookshelves",
        "west bridge"
      ],
      [
        "bookshelves",
        "reading-area",
        "screened double doorway"
      ],
      [
        "reading-area",
        "archive",
        "east bridge"
      ]
    ],
    "signature": "Repair successor: three detached-scale pavilions connected by two offset narrow covered bridges; large intervening exterior voids and distinct elongated silhouette. Same ID, old source retained."
  },
  {
    "category": "butcher",
    "biome": "temperate",
    "size": "medium",
    "variation": 4,
    "title": "Oakharvest Three-Yard Provision Hall",
    "extents": {
      "x": 63,
      "y": 10,
      "z": 47
    },
    "parts": [
      [
        3,
        3,
        18,
        17
      ],
      [
        19,
        10,
        25,
        14
      ],
      [
        26,
        3,
        42,
        34
      ],
      [
        43,
        24,
        48,
        28
      ],
      [
        49,
        17,
        59,
        41
      ],
      [
        26,
        35,
        34,
        43
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        10,
        14,
        [
          11,
          12
        ]
      ],
      [
        "x",
        26,
        10,
        14,
        [
          11,
          12
        ]
      ],
      [
        "z",
        17,
        27,
        41,
        [
          32,
          33
        ]
      ],
      [
        "x",
        42,
        24,
        28,
        [
          25,
          26
        ]
      ],
      [
        "x",
        49,
        24,
        28,
        [
          25,
          26
        ]
      ],
      [
        "z",
        34,
        27,
        33,
        [
          30,
          31
        ]
      ],
      [
        "z",
        31,
        50,
        58,
        [
          54,
          55
        ]
      ]
    ],
    "entry": [
      [
        3,
        10
      ],
      [
        3,
        11
      ]
    ],
    "windows": [
      [
        6,
        3
      ],
      [
        15,
        3
      ],
      [
        6,
        17
      ],
      [
        15,
        17
      ],
      [
        26,
        6
      ],
      [
        33,
        3
      ],
      [
        40,
        3
      ],
      [
        42,
        11
      ],
      [
        26,
        25
      ],
      [
        42,
        20
      ],
      [
        28,
        43
      ],
      [
        32,
        43
      ],
      [
        49,
        20
      ],
      [
        59,
        20
      ],
      [
        59,
        36
      ],
      [
        55,
        41
      ]
    ],
    "posts": [
      [
        8,
        6
      ],
      [
        14,
        13
      ],
      [
        30,
        7
      ],
      [
        38,
        12
      ],
      [
        30,
        22
      ],
      [
        38,
        30
      ],
      [
        30,
        40
      ],
      [
        53,
        21
      ],
      [
        56,
        29
      ],
      [
        53,
        37
      ]
    ],
    "ridge": [
      [
        6,
        6,
        15,
        6
      ],
      [
        9,
        14,
        16,
        14
      ],
      [
        29,
        7,
        39,
        7
      ],
      [
        35,
        20,
        35,
        31
      ],
      [
        28,
        39,
        32,
        39
      ],
      [
        54,
        20,
        54,
        38
      ]
    ],
    "fixtures": [
      [
        7,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        13,
        6,
        "provision-display",
        "pack5:087"
      ],
      [
        30,
        10,
        "packing-table",
        "pack4:059"
      ],
      [
        39,
        14,
        "weighing-table",
        "pack4:059"
      ],
      [
        29,
        26,
        "preparation-table",
        "pack4:059"
      ],
      [
        38,
        23,
        "stock-crate",
        "pack4:057"
      ],
      [
        30,
        38,
        "dispatch-table",
        "pack4:059"
      ],
      [
        53,
        23,
        "cold-stock",
        "pack4:057"
      ],
      [
        56,
        37,
        "cold-store-rack",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        10,
        13,
        "unlit-lantern"
      ],
      [
        36,
        27,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Public provision hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 17,
          "z0": 4,
          "z1": 16
        },
        "target": [
          10,
          10
        ]
      },
      {
        "name": "North packing and weighing gallery",
        "uses": [
          "packing"
        ],
        "bounds": {
          "x0": 27,
          "x1": 41,
          "z0": 4,
          "z1": 16
        },
        "target": [
          34,
          12
        ]
      },
      {
        "name": "Central preparation room",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 27,
          "x1": 41,
          "z0": 18,
          "z1": 33
        },
        "target": [
          34,
          24
        ]
      },
      {
        "name": "South dispatch annex",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 27,
          "x1": 33,
          "z0": 35,
          "z1": 42
        },
        "target": [
          30,
          39
        ]
      },
      {
        "name": "East distribution gallery",
        "uses": [
          "distribution"
        ],
        "bounds": {
          "x0": 50,
          "x1": 58,
          "z0": 18,
          "z1": 30
        },
        "target": [
          54,
          26
        ]
      },
      {
        "name": "Separated cold stock hall",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 50,
          "x1": 58,
          "z0": 32,
          "z1": 40
        },
        "target": [
          54,
          36
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west doors"
      ],
      [
        "sales-floor",
        "packing",
        "west link"
      ],
      [
        "packing",
        "butcher-workspace",
        "central screen"
      ],
      [
        "butcher-workspace",
        "dispatch",
        "south annex"
      ],
      [
        "butcher-workspace",
        "distribution",
        "east link"
      ],
      [
        "distribution",
        "cold-storage",
        "east screen"
      ]
    ],
    "signature": "Three unequal trade pavilions joined by offset narrow covered links, central southern dispatch spur and independently separated cold-stock room."
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:015',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=s.biome==='snow'?'pack3:025':s.biome==='enchanted-forest'?'pack3:026':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',roof);}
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
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'covered asymmetric footprint with supported source ridges',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}
export function getBuilderASession06(){return SPECS.map(build);}
