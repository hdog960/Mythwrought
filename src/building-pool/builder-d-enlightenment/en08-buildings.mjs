// EN08 original full-deck designs; prior sources retained.
const SPECS=[
  {
    "category": "market-square",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 1,
    "title": "Fernwake Three-Spur Trading Court",
    "extents": {
      "x": 39,
      "y": 10,
      "z": 37
    },
    "parts": [
      [
        4,
        3,
        33,
        10
      ],
      [
        4,
        10,
        13,
        26
      ],
      [
        24,
        10,
        33,
        22
      ],
      [
        10,
        22,
        21,
        32
      ]
    ],
    "partitions": [
      [
        "z",
        10,
        4,
        13,
        [
          8,
          9
        ]
      ],
      [
        "z",
        10,
        24,
        33,
        [
          28,
          29
        ]
      ],
      [
        "x",
        13,
        22,
        26,
        [
          24,
          25
        ]
      ]
    ],
    "entry": [
      [
        18,
        3
      ],
      [
        19,
        3
      ]
    ],
    "windows": [
      [
        7,
        3
      ],
      [
        30,
        3
      ],
      [
        4,
        7
      ],
      [
        33,
        7
      ],
      [
        4,
        15
      ],
      [
        4,
        23
      ],
      [
        13,
        16
      ],
      [
        33,
        15
      ],
      [
        33,
        20
      ],
      [
        24,
        17
      ],
      [
        10,
        29
      ],
      [
        21,
        28
      ],
      [
        13,
        32
      ],
      [
        18,
        32
      ]
    ],
    "posts": [
      [
        8,
        6
      ],
      [
        27,
        6
      ],
      [
        8,
        17
      ],
      [
        10,
        24
      ],
      [
        28,
        15
      ],
      [
        29,
        20
      ],
      [
        15,
        26
      ],
      [
        18,
        29
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        11,
        6,
        "vendor-display",
        "pack5:087"
      ],
      [
        25,
        8,
        "vendor-counter",
        "pack5:086"
      ],
      [
        6,
        19,
        "vendor-table",
        "pack4:059"
      ],
      [
        30,
        18,
        "vendor-table",
        "pack4:059"
      ],
      [
        16,
        28,
        "records-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        20,
        7,
        "unlit-lantern"
      ],
      [
        12,
        30,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Covered entry market street",
        "uses": [
          "square",
          "public-circulation",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 5,
          "x1": 32,
          "z0": 4,
          "z1": 9
        },
        "target": [
          18,
          7
        ]
      },
      {
        "name": "Western fern arcade",
        "uses": [
          "west-stalls"
        ],
        "bounds": {
          "x0": 5,
          "x1": 12,
          "z0": 11,
          "z1": 25
        },
        "target": [
          9,
          19
        ]
      },
      {
        "name": "East herb stall spur",
        "uses": [
          "east-stalls"
        ],
        "bounds": {
          "x0": 25,
          "x1": 32,
          "z0": 11,
          "z1": 21
        },
        "target": [
          28,
          17
        ]
      },
      {
        "name": "Offset rear exchange pavilion",
        "uses": [
          "exchange"
        ],
        "bounds": {
          "x0": 14,
          "x1": 20,
          "z0": 23,
          "z1": 31
        },
        "target": [
          17,
          27
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "front double doorway"
      ],
      [
        "public-circulation",
        "west-stalls",
        "west double portal"
      ],
      [
        "public-circulation",
        "east-stalls",
        "east double portal"
      ],
      [
        "west-stalls",
        "exchange",
        "offset double portal"
      ]
    ],
    "signature": "Three uneven covered spurs with an open central garden recess and an offset rear exchange pavilion."
  },
  {
    "category": "tailor",
    "biome": "snow",
    "size": "large",
    "variation": 4,
    "title": "Rimeweave Split-Lantern Textile Hall",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 66
    },
    "parts": [
      [
        20,
        3,
        46,
        14
      ],
      [
        5,
        12,
        24,
        31
      ],
      [
        42,
        12,
        65,
        26
      ],
      [
        21,
        24,
        45,
        40
      ],
      [
        9,
        37,
        29,
        53
      ],
      [
        37,
        38,
        62,
        57
      ],
      [
        23,
        50,
        44,
        62
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        12,
        14,
        [
          13
        ]
      ],
      [
        "x",
        42,
        12,
        14,
        [
          13
        ]
      ],
      [
        "z",
        31,
        21,
        24,
        [
          22,
          23
        ]
      ],
      [
        "z",
        26,
        42,
        45,
        [
          43,
          44
        ]
      ],
      [
        "z",
        37,
        21,
        29,
        [
          25,
          26
        ]
      ],
      [
        "z",
        38,
        37,
        45,
        [
          39,
          40
        ]
      ],
      [
        "z",
        50,
        23,
        29,
        [
          25,
          26
        ]
      ]
    ],
    "entry": [
      [
        32,
        3
      ],
      [
        33,
        3
      ]
    ],
    "windows": [
      [
        24,
        3
      ],
      [
        42,
        3
      ],
      [
        20,
        8
      ],
      [
        46,
        8
      ],
      [
        5,
        17
      ],
      [
        5,
        26
      ],
      [
        13,
        31
      ],
      [
        65,
        16
      ],
      [
        65,
        23
      ],
      [
        55,
        26
      ],
      [
        21,
        34
      ],
      [
        45,
        33
      ],
      [
        9,
        42
      ],
      [
        9,
        49
      ],
      [
        16,
        53
      ],
      [
        62,
        44
      ],
      [
        62,
        53
      ],
      [
        50,
        57
      ],
      [
        23,
        58
      ],
      [
        44,
        59
      ],
      [
        28,
        62
      ],
      [
        39,
        62
      ]
    ],
    "posts": [
      [
        24,
        6
      ],
      [
        42,
        9
      ],
      [
        10,
        18
      ],
      [
        18,
        25
      ],
      [
        49,
        16
      ],
      [
        60,
        22
      ],
      [
        28,
        30
      ],
      [
        39,
        33
      ],
      [
        13,
        42
      ],
      [
        20,
        49
      ],
      [
        43,
        45
      ],
      [
        57,
        52
      ],
      [
        29,
        56
      ],
      [
        40,
        60
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        28,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        38,
        8,
        "garment-display",
        "pack5:087"
      ],
      [
        12,
        22,
        "cutting-table",
        "pack4:059"
      ],
      [
        53,
        19,
        "fitting-bench",
        "pack4:058"
      ],
      [
        31,
        32,
        "sorting-table",
        "pack4:059"
      ],
      [
        14,
        47,
        "cloth-stock",
        "pack4:057"
      ],
      [
        50,
        48,
        "weaving-table",
        "pack4:059"
      ],
      [
        33,
        58,
        "dispatch-counter",
        "pack5:086"
      ]
    ],
    "decor": [
      [
        35,
        9,
        "unlit-lantern"
      ],
      [
        33,
        36,
        "unlit-lantern"
      ],
      [
        39,
        57,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Winter garment sales hall",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 21,
          "x1": 45,
          "z0": 4,
          "z1": 11
        },
        "target": [
          33,
          7
        ]
      },
      {
        "name": "West cutting hall",
        "uses": [
          "cutting"
        ],
        "bounds": {
          "x0": 6,
          "x1": 23,
          "z0": 15,
          "z1": 30
        },
        "target": [
          15,
          22
        ]
      },
      {
        "name": "East fitting hall",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 43,
          "x1": 64,
          "z0": 15,
          "z1": 25
        },
        "target": [
          54,
          20
        ]
      },
      {
        "name": "Central textile sorting hall",
        "uses": [
          "sorting"
        ],
        "bounds": {
          "x0": 25,
          "x1": 41,
          "z0": 25,
          "z1": 36
        },
        "target": [
          34,
          31
        ]
      },
      {
        "name": "West cloth stock wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 10,
          "x1": 28,
          "z0": 39,
          "z1": 52
        },
        "target": [
          19,
          45
        ]
      },
      {
        "name": "East loom wing",
        "uses": [
          "weaving"
        ],
        "bounds": {
          "x0": 38,
          "x1": 61,
          "z0": 40,
          "z1": 56
        },
        "target": [
          51,
          45
        ]
      },
      {
        "name": "Rear dispatch pavilion",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 24,
          "x1": 43,
          "z0": 54,
          "z1": 61
        },
        "target": [
          34,
          57
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double doorway"
      ],
      [
        "sales-floor",
        "cutting",
        "west portal"
      ],
      [
        "sales-floor",
        "fitting-area",
        "east portal"
      ],
      [
        "cutting",
        "sorting",
        "west transfer"
      ],
      [
        "fitting-area",
        "sorting",
        "east transfer"
      ],
      [
        "sorting",
        "storage",
        "west stock portal"
      ],
      [
        "sorting",
        "weaving",
        "east loom portal"
      ],
      [
        "storage",
        "dispatch",
        "rear portal"
      ]
    ],
    "signature": "Offset seven-hall textile complex, split cutting and fitting wings, broad central sorting chamber and independently sheltered loom and stock spaces."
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






export function getEn08Buildings(){return SPECS.map(build);}
