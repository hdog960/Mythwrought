// Builder A S08 two original commercial coordinate plans; unchanged S07 compiler.
const SPECS=[
  {
    "category": "market-square",
    "biome": "temperate",
    "size": "medium",
    "variation": 4,
    "title": "Hazelring Four-Way Market Hall",
    "extents": {
      "x": 61,
      "y": 10,
      "z": 57
    },
    "parts": [
      [
        22,
        3,
        36,
        15
      ],
      [
        4,
        16,
        25,
        32
      ],
      [
        26,
        16,
        43,
        36
      ],
      [
        44,
        22,
        56,
        42
      ],
      [
        22,
        37,
        36,
        51
      ],
      [
        36,
        44,
        49,
        51
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        23,
        36,
        [
          28,
          29
        ]
      ],
      [
        "x",
        25,
        17,
        31,
        [
          22,
          23,
          27,
          28
        ]
      ],
      [
        "x",
        43,
        23,
        35,
        [
          28,
          29
        ]
      ],
      [
        "z",
        36,
        26,
        36,
        [
          30,
          31
        ]
      ],
      [
        "x",
        36,
        45,
        50,
        [
          47,
          48
        ]
      ]
    ],
    "entry": [
      [
        28,
        3
      ],
      [
        29,
        3
      ]
    ],
    "windows": [
      [
        24,
        3
      ],
      [
        34,
        3
      ],
      [
        22,
        8
      ],
      [
        36,
        9
      ],
      [
        7,
        16
      ],
      [
        4,
        21
      ],
      [
        4,
        29
      ],
      [
        10,
        32
      ],
      [
        20,
        32
      ],
      [
        39,
        16
      ],
      [
        43,
        19
      ],
      [
        56,
        25
      ],
      [
        56,
        38
      ],
      [
        49,
        42
      ],
      [
        22,
        43
      ],
      [
        22,
        48
      ],
      [
        27,
        51
      ],
      [
        46,
        51
      ],
      [
        49,
        47
      ]
    ],
    "posts": [
      [
        25,
        7
      ],
      [
        33,
        11
      ],
      [
        9,
        20
      ],
      [
        20,
        24
      ],
      [
        30,
        20
      ],
      [
        39,
        30
      ],
      [
        49,
        26
      ],
      [
        53,
        36
      ],
      [
        26,
        43
      ],
      [
        33,
        48
      ],
      [
        44,
        47
      ]
    ],
    "ridge": [
      [
        27,
        6,
        32,
        6
      ],
      [
        8,
        25,
        23,
        25
      ],
      [
        29,
        26,
        40,
        26
      ],
      [
        49,
        25,
        49,
        39
      ],
      [
        28,
        40,
        28,
        48
      ],
      [
        39,
        47,
        46,
        47
      ]
    ],
    "fixtures": [
      [
        26,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        10,
        19,
        "vendor-stall",
        "pack5:087"
      ],
      [
        19,
        28,
        "vendor-stall",
        "pack5:087"
      ],
      [
        33,
        22,
        "trade-table",
        "pack4:059"
      ],
      [
        37,
        32,
        "vendor-stall",
        "pack5:087"
      ],
      [
        48,
        30,
        "provision-table",
        "pack4:059"
      ],
      [
        52,
        39,
        "stock-crate",
        "pack4:057"
      ],
      [
        25,
        47,
        "rest-bench",
        "pack4:058"
      ],
      [
        44,
        48,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        31,
        12,
        "unlit-lantern"
      ],
      [
        32,
        28,
        "unlit-lantern"
      ],
      [
        47,
        35,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northern market entrance",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 23,
          "x1": 35,
          "z0": 4,
          "z1": 14
        },
        "target": [
          29,
          9
        ]
      },
      {
        "name": "West vendor gallery",
        "uses": [
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 5,
          "x1": 24,
          "z0": 17,
          "z1": 31
        },
        "target": [
          14,
          23
        ]
      },
      {
        "name": "Central market hall",
        "uses": [
          "square"
        ],
        "bounds": {
          "x0": 26,
          "x1": 42,
          "z0": 17,
          "z1": 35
        },
        "target": [
          33,
          28
        ]
      },
      {
        "name": "East provision gallery",
        "uses": [
          "supply"
        ],
        "bounds": {
          "x0": 44,
          "x1": 55,
          "z0": 23,
          "z1": 41
        },
        "target": [
          50,
          33
        ]
      },
      {
        "name": "Southern sheltered seating",
        "uses": [
          "rest"
        ],
        "bounds": {
          "x0": 23,
          "x1": 35,
          "z0": 37,
          "z1": 50
        },
        "target": [
          29,
          45
        ]
      },
      {
        "name": "Rear stock wing",
        "uses": [
          "stock"
        ],
        "bounds": {
          "x0": 37,
          "x1": 48,
          "z0": 45,
          "z1": 50
        },
        "target": [
          43,
          46
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "north gates"
      ],
      [
        "public-circulation",
        "square",
        "entry screen"
      ],
      [
        "square",
        "vendor-stalls",
        "west doors"
      ],
      [
        "square",
        "supply",
        "east doors"
      ],
      [
        "square",
        "rest",
        "south doors"
      ],
      [
        "rest",
        "stock",
        "rear partition"
      ]
    ],
    "signature": "Four unequal projecting trade arms with asymmetrical rear stock spur and offset east gallery."
  },
  {
    "category": "tailor",
    "biome": "mountain",
    "size": "medium",
    "variation": 4,
    "title": "Stoneweft Stepped Loomhouse",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 50
    },
    "parts": [
      [
        3,
        3,
        19,
        15
      ],
      [
        16,
        16,
        19,
        21
      ],
      [
        9,
        22,
        29,
        34
      ],
      [
        25,
        35,
        29,
        40
      ],
      [
        22,
        41,
        43,
        46
      ],
      [
        30,
        24,
        37,
        28
      ],
      [
        38,
        12,
        55,
        35
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        16,
        19,
        [
          17,
          18
        ]
      ],
      [
        "z",
        22,
        16,
        19,
        [
          17,
          18
        ]
      ],
      [
        "z",
        34,
        25,
        29,
        [
          26,
          27
        ]
      ],
      [
        "z",
        41,
        25,
        29,
        [
          26,
          27
        ]
      ],
      [
        "x",
        29,
        24,
        28,
        [
          25,
          26
        ]
      ],
      [
        "x",
        38,
        24,
        28,
        [
          25,
          26
        ]
      ],
      [
        "x",
        19,
        23,
        33,
        [
          27,
          28
        ]
      ],
      [
        "z",
        23,
        39,
        54,
        [
          46,
          47
        ]
      ]
    ],
    "entry": [
      [
        3,
        9
      ],
      [
        3,
        10
      ]
    ],
    "windows": [
      [
        3,
        6
      ],
      [
        3,
        13
      ],
      [
        7,
        3
      ],
      [
        15,
        3
      ],
      [
        19,
        7
      ],
      [
        9,
        25
      ],
      [
        9,
        31
      ],
      [
        13,
        34
      ],
      [
        22,
        22
      ],
      [
        29,
        31
      ],
      [
        22,
        43
      ],
      [
        34,
        46
      ],
      [
        40,
        46
      ],
      [
        43,
        43
      ],
      [
        38,
        15
      ],
      [
        44,
        12
      ],
      [
        51,
        12
      ],
      [
        55,
        16
      ],
      [
        55,
        30
      ],
      [
        49,
        35
      ]
    ],
    "posts": [
      [
        7,
        7
      ],
      [
        15,
        12
      ],
      [
        13,
        26
      ],
      [
        24,
        25
      ],
      [
        26,
        31
      ],
      [
        43,
        17
      ],
      [
        51,
        20
      ],
      [
        42,
        30
      ],
      [
        52,
        32
      ],
      [
        32,
        43
      ],
      [
        39,
        44
      ]
    ],
    "ridge": [
      [
        7,
        11,
        16,
        11
      ],
      [
        13,
        30,
        27,
        30
      ],
      [
        42,
        16,
        52,
        16
      ],
      [
        45,
        29,
        53,
        29
      ],
      [
        25,
        44,
        40,
        44
      ]
    ],
    "fixtures": [
      [
        7,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        14,
        7,
        "garment-display",
        "pack5:087"
      ],
      [
        13,
        28,
        "fitting-bench",
        "pack4:058"
      ],
      [
        24,
        29,
        "cutting-table",
        "pack4:059"
      ],
      [
        42,
        18,
        "fabric-stock",
        "pack4:057"
      ],
      [
        50,
        16,
        "fabric-display",
        "pack5:087"
      ],
      [
        43,
        27,
        "finishing-table",
        "pack4:059"
      ],
      [
        51,
        31,
        "dye-preparation-table",
        "pack4:059"
      ],
      [
        33,
        42,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        11,
        12,
        "unlit-lantern"
      ],
      [
        27,
        26,
        "unlit-lantern"
      ],
      [
        49,
        28,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front garment gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 4,
          "x1": 18,
          "z0": 4,
          "z1": 14
        },
        "target": [
          11,
          9
        ]
      },
      {
        "name": "West private fitting room",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 10,
          "x1": 18,
          "z0": 23,
          "z1": 33
        },
        "target": [
          15,
          27
        ]
      },
      {
        "name": "Central cutting gallery",
        "uses": [
          "cutting"
        ],
        "bounds": {
          "x0": 20,
          "x1": 28,
          "z0": 23,
          "z1": 33
        },
        "target": [
          24,
          27
        ]
      },
      {
        "name": "East fabric store",
        "uses": [
          "fabric-stock"
        ],
        "bounds": {
          "x0": 39,
          "x1": 54,
          "z0": 13,
          "z1": 22
        },
        "target": [
          46,
          18
        ]
      },
      {
        "name": "East finishing and dye hall",
        "uses": [
          "finishing",
          "dye-preparation"
        ],
        "bounds": {
          "x0": 39,
          "x1": 54,
          "z0": 24,
          "z1": 34
        },
        "target": [
          46,
          29
        ]
      },
      {
        "name": "Lower dispatch annex",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 23,
          "x1": 42,
          "z0": 42,
          "z1": 45
        },
        "target": [
          36,
          43
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west gates"
      ],
      [
        "sales-floor",
        "fitting-area",
        "upper covered neck"
      ],
      [
        "fitting-area",
        "cutting",
        "screen"
      ],
      [
        "cutting",
        "finishing",
        "east covered link"
      ],
      [
        "finishing",
        "fabric-stock",
        "east screen"
      ],
      [
        "cutting",
        "dispatch",
        "lower covered neck"
      ]
    ],
    "signature": "Three descending stepped galleries with perpendicular loom and finishing hall, distinct narrow dispatch wing."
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
export function getBuilderASession08(){return SPECS.map(build);}
