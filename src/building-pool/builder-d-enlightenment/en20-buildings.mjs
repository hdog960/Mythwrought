// EN20 isolated original enchanted-forest architectures using unchanged EN19 full-deck compiler.
const SPECS=[
  {
    "category": "butcher",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 4,
    "title": "Ferncleft Split-Glade Provisioner",
    "extents": {
      "x": 62,
      "y": 10,
      "z": 57
    },
    "parts": [
      [
        5,
        5,
        23,
        23
      ],
      [
        23,
        13,
        44,
        23
      ],
      [
        44,
        5,
        54,
        32
      ],
      [
        33,
        32,
        54,
        46
      ],
      [
        17,
        36,
        33,
        46
      ]
    ],
    "partitions": [
      [
        "x",
        23,
        13,
        23,
        [
          17,
          18
        ]
      ],
      [
        "x",
        44,
        13,
        23,
        [
          17,
          18
        ]
      ],
      [
        "z",
        32,
        44,
        54,
        [
          48,
          49
        ]
      ],
      [
        "x",
        33,
        36,
        46,
        [
          40,
          41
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
        9,
        9
      ],
      [
        19,
        10
      ],
      [
        10,
        19
      ],
      [
        19,
        20
      ],
      [
        29,
        16
      ],
      [
        38,
        20
      ],
      [
        48,
        10
      ],
      [
        51,
        26
      ],
      [
        38,
        36
      ],
      [
        46,
        40
      ],
      [
        50,
        43
      ],
      [
        23,
        40
      ],
      [
        29,
        43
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
        20,
        8,
        "provisions-display",
        "pack5:087"
      ],
      [
        8,
        20,
        "provisions-display",
        "pack5:087"
      ],
      [
        35,
        15,
        "service-bench",
        "pack4:058"
      ],
      [
        47,
        7,
        "cutting-table",
        "pack4:059"
      ],
      [
        52,
        25,
        "cutting-table",
        "pack4:059"
      ],
      [
        35,
        34,
        "cold-storage",
        "pack4:057"
      ],
      [
        52,
        43,
        "storage",
        "pack4:057"
      ],
      [
        19,
        38,
        "preparation-table",
        "pack4:059"
      ],
      [
        30,
        44,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        16,
        7,
        "unlit-lantern"
      ],
      [
        32,
        20,
        "unlit-lantern"
      ],
      [
        50,
        15,
        "unlit-lantern"
      ],
      [
        44,
        44,
        "unlit-lantern"
      ],
      [
        25,
        38,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Glade sales chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 22,
          "z1": 22
        },
        "target": [
          14,
          14
        ]
      },
      {
        "name": "Covered weighing lane",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 24,
          "z0": 14,
          "x1": 43,
          "z1": 22
        },
        "target": [
          34,
          18
        ]
      },
      {
        "name": "Long cutting wing",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 45,
          "z0": 6,
          "x1": 53,
          "z1": 31
        },
        "target": [
          49,
          23
        ]
      },
      {
        "name": "Southern cold hall",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 34,
          "z0": 33,
          "x1": 53,
          "z1": 45
        },
        "target": [
          44,
          38
        ]
      },
      {
        "name": "Rear preparation glade",
        "uses": [
          "storage",
          "preparation"
        ],
        "bounds": {
          "x0": 18,
          "z0": 37,
          "x1": 32,
          "z1": 45
        },
        "target": [
          25,
          42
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
        "butcher-workspace",
        "double portal"
      ],
      [
        "butcher-workspace",
        "cold-storage",
        "double portal"
      ],
      [
        "cold-storage",
        "storage",
        "double portal"
      ]
    ],
    "signature": "An asymmetric stepped glade perimeter, with an open central grove and elongated cutting wing leading through a broad cold hall into a short rear preparation wing.",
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
        5,
        22
      ],
      [
        7,
        5
      ],
      [
        7,
        23
      ],
      [
        12,
        23
      ],
      [
        17,
        5
      ],
      [
        17,
        23
      ],
      [
        22,
        5
      ],
      [
        22,
        23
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
        27,
        13
      ],
      [
        27,
        23
      ],
      [
        32,
        13
      ],
      [
        32,
        23
      ],
      [
        37,
        13
      ],
      [
        37,
        23
      ],
      [
        42,
        13
      ],
      [
        42,
        23
      ],
      [
        44,
        7
      ],
      [
        44,
        12
      ],
      [
        44,
        27
      ],
      [
        47,
        5
      ],
      [
        52,
        5
      ],
      [
        54,
        7
      ],
      [
        54,
        12
      ],
      [
        54,
        17
      ],
      [
        54,
        22
      ],
      [
        54,
        27
      ],
      [
        54,
        32
      ],
      [
        37,
        32
      ],
      [
        37,
        46
      ],
      [
        42,
        32
      ],
      [
        42,
        46
      ],
      [
        47,
        46
      ],
      [
        52,
        46
      ],
      [
        54,
        37
      ],
      [
        54,
        42
      ],
      [
        17,
        37
      ],
      [
        17,
        42
      ],
      [
        22,
        36
      ],
      [
        22,
        46
      ],
      [
        27,
        36
      ],
      [
        27,
        46
      ],
      [
        32,
        36
      ],
      [
        32,
        46
      ]
    ]
  },
  {
    "category": "tailor",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 3,
    "title": "Moonthread Seven-Court Atelier",
    "extents": {
      "x": 92,
      "y": 10,
      "z": 81
    },
    "parts": [
      [
        34,
        4,
        50,
        19
      ],
      [
        12,
        19,
        72,
        31
      ],
      [
        8,
        31,
        28,
        52
      ],
      [
        56,
        31,
        78,
        51
      ],
      [
        28,
        43,
        56,
        52
      ],
      [
        39,
        52,
        55,
        70
      ],
      [
        55,
        61,
        72,
        75
      ]
    ],
    "partitions": [
      [
        "z",
        19,
        34,
        50,
        [
          41,
          42
        ]
      ],
      [
        "z",
        31,
        12,
        28,
        [
          19,
          20
        ]
      ],
      [
        "z",
        31,
        56,
        72,
        [
          64,
          65
        ]
      ],
      [
        "x",
        28,
        43,
        52,
        [
          47,
          48
        ]
      ],
      [
        "x",
        56,
        43,
        51,
        [
          47,
          48
        ]
      ],
      [
        "z",
        52,
        39,
        55,
        [
          46,
          47
        ]
      ],
      [
        "x",
        55,
        61,
        70,
        [
          65,
          66
        ]
      ]
    ],
    "entry": [
      [
        41,
        4
      ],
      [
        42,
        4
      ]
    ],
    "posts": [
      [
        37,
        9
      ],
      [
        47,
        13
      ],
      [
        18,
        23
      ],
      [
        30,
        25
      ],
      [
        42,
        25
      ],
      [
        55,
        25
      ],
      [
        67,
        25
      ],
      [
        12,
        35
      ],
      [
        23,
        39
      ],
      [
        13,
        46
      ],
      [
        24,
        49
      ],
      [
        61,
        36
      ],
      [
        73,
        40
      ],
      [
        62,
        48
      ],
      [
        74,
        47
      ],
      [
        34,
        46
      ],
      [
        43,
        48
      ],
      [
        51,
        46
      ],
      [
        43,
        57
      ],
      [
        51,
        59
      ],
      [
        45,
        65
      ],
      [
        59,
        64
      ],
      [
        67,
        69
      ],
      [
        62,
        72
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        36,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        48,
        9,
        "garment-display",
        "pack5:087"
      ],
      [
        15,
        21,
        "garment-display",
        "pack5:087"
      ],
      [
        27,
        28,
        "garment-display",
        "pack5:087"
      ],
      [
        60,
        21,
        "garment-display",
        "pack5:087"
      ],
      [
        70,
        28,
        "garment-display",
        "pack5:087"
      ],
      [
        10,
        33,
        "fitting-bench",
        "pack4:058"
      ],
      [
        26,
        49,
        "storage",
        "pack4:057"
      ],
      [
        10,
        49,
        "fitting-bench",
        "pack4:058"
      ],
      [
        59,
        33,
        "cutting-table",
        "pack4:059"
      ],
      [
        75,
        48,
        "work-table",
        "pack4:059"
      ],
      [
        30,
        45,
        "work-table",
        "pack4:059"
      ],
      [
        53,
        50,
        "storage",
        "pack4:057"
      ],
      [
        41,
        55,
        "work-table",
        "pack4:059"
      ],
      [
        53,
        68,
        "storage",
        "pack4:057"
      ],
      [
        58,
        62,
        "garment-display",
        "pack5:087"
      ],
      [
        70,
        73,
        "work-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        45,
        6,
        "unlit-lantern"
      ],
      [
        37,
        28,
        "unlit-lantern"
      ],
      [
        53,
        22,
        "unlit-lantern"
      ],
      [
        17,
        42,
        "unlit-lantern"
      ],
      [
        69,
        44,
        "unlit-lantern"
      ],
      [
        39,
        45,
        "unlit-lantern"
      ],
      [
        49,
        63,
        "unlit-lantern"
      ],
      [
        65,
        72,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Moonlit arrival",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 35,
          "z0": 5,
          "x1": 49,
          "z1": 18
        },
        "target": [
          43,
          12
        ]
      },
      {
        "name": "Grand transverse textile hall",
        "uses": [
          "garment-display"
        ],
        "bounds": {
          "x0": 13,
          "z0": 20,
          "x1": 71,
          "z1": 30
        },
        "target": [
          43,
          27
        ]
      },
      {
        "name": "Western fitting court",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 9,
          "z0": 32,
          "x1": 27,
          "z1": 51
        },
        "target": [
          20,
          44
        ]
      },
      {
        "name": "Eastern cutting court",
        "uses": [
          "workshop"
        ],
        "bounds": {
          "x0": 57,
          "z0": 32,
          "x1": 77,
          "z1": 50
        },
        "target": [
          66,
          42
        ]
      },
      {
        "name": "Covered rear gallery",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 29,
          "z0": 44,
          "x1": 55,
          "z1": 51
        },
        "target": [
          45,
          47
        ]
      },
      {
        "name": "Long finishing studio",
        "uses": [
          "workshop"
        ],
        "bounds": {
          "x0": 40,
          "z0": 53,
          "x1": 54,
          "z1": 69
        },
        "target": [
          48,
          61
        ]
      },
      {
        "name": "Offset premium display salon",
        "uses": [
          "garment-display"
        ],
        "bounds": {
          "x0": 56,
          "z0": 62,
          "x1": 71,
          "z1": 74
        },
        "target": [
          64,
          68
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
        "garment-display",
        "double portal"
      ],
      [
        "garment-display",
        "fitting-area",
        "western portal"
      ],
      [
        "garment-display",
        "workshop",
        "eastern portal"
      ],
      [
        "fitting-area",
        "public-circulation",
        "western return"
      ],
      [
        "workshop",
        "public-circulation",
        "eastern return"
      ],
      [
        "public-circulation",
        "workshop",
        "southern portal"
      ],
      [
        "workshop",
        "garment-display",
        "offset salon portal"
      ]
    ],
    "signature": "A monumental axial entrance meets a sixty-one-cell transverse textile hall, unequal fitting and cutting courts connected by a rear gallery around a central grove, and a long finishing studio opening into an offset premium salon.",
    "windows": [
      [
        34,
        7
      ],
      [
        34,
        12
      ],
      [
        34,
        17
      ],
      [
        37,
        4
      ],
      [
        47,
        4
      ],
      [
        50,
        7
      ],
      [
        50,
        12
      ],
      [
        50,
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
        19
      ],
      [
        22,
        19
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
        32,
        31
      ],
      [
        37,
        31
      ],
      [
        42,
        31
      ],
      [
        47,
        31
      ],
      [
        52,
        19
      ],
      [
        52,
        31
      ],
      [
        57,
        19
      ],
      [
        62,
        19
      ],
      [
        67,
        19
      ],
      [
        72,
        22
      ],
      [
        72,
        27
      ],
      [
        8,
        32
      ],
      [
        8,
        37
      ],
      [
        8,
        42
      ],
      [
        8,
        47
      ],
      [
        12,
        52
      ],
      [
        17,
        52
      ],
      [
        22,
        52
      ],
      [
        27,
        52
      ],
      [
        28,
        32
      ],
      [
        28,
        37
      ],
      [
        28,
        42
      ],
      [
        56,
        32
      ],
      [
        56,
        37
      ],
      [
        56,
        42
      ],
      [
        57,
        51
      ],
      [
        62,
        51
      ],
      [
        67,
        51
      ],
      [
        72,
        51
      ],
      [
        77,
        31
      ],
      [
        77,
        51
      ],
      [
        78,
        32
      ],
      [
        78,
        37
      ],
      [
        78,
        42
      ],
      [
        78,
        47
      ],
      [
        32,
        43
      ],
      [
        32,
        52
      ],
      [
        37,
        43
      ],
      [
        37,
        52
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
        39,
        57
      ],
      [
        39,
        62
      ],
      [
        39,
        67
      ],
      [
        42,
        70
      ],
      [
        47,
        70
      ],
      [
        52,
        70
      ],
      [
        55,
        57
      ],
      [
        55,
        72
      ],
      [
        57,
        61
      ],
      [
        57,
        75
      ],
      [
        62,
        61
      ],
      [
        62,
        75
      ],
      [
        67,
        61
      ],
      [
        67,
        75
      ],
      [
        72,
        62
      ],
      [
        72,
        67
      ],
      [
        72,
        72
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










export function getEn20Buildings(){return SPECS.map(build);}
