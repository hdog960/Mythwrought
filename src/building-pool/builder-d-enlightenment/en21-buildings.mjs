// EN21 isolated original enchanted forest architectures using unchanged EN20 full-deck compiler.
const SPECS=[
  {
    "category": "market-square",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 3,
    "title": "Elderbloom Ring of Lanterns Exchange",
    "extents": {
      "x": 95,
      "y": 10,
      "z": 84
    },
    "parts": [
      [
        9,
        7,
        38,
        23
      ],
      [
        38,
        12,
        70,
        23
      ],
      [
        70,
        7,
        84,
        40
      ],
      [
        9,
        23,
        24,
        55
      ],
      [
        24,
        43,
        43,
        55
      ],
      [
        43,
        43,
        70,
        61
      ],
      [
        70,
        40,
        84,
        61
      ],
      [
        43,
        61,
        59,
        76
      ]
    ],
    "partitions": [
      [
        "x",
        38,
        12,
        23,
        [
          17,
          18
        ]
      ],
      [
        "x",
        70,
        12,
        23,
        [
          17,
          18
        ]
      ],
      [
        "z",
        23,
        9,
        24,
        [
          15,
          16
        ]
      ],
      [
        "x",
        24,
        43,
        55,
        [
          48,
          49
        ]
      ],
      [
        "x",
        43,
        43,
        55,
        [
          48,
          49
        ]
      ],
      [
        "z",
        40,
        70,
        84,
        [
          76,
          77
        ]
      ],
      [
        "x",
        70,
        43,
        61,
        [
          51,
          52
        ]
      ],
      [
        "z",
        61,
        43,
        59,
        [
          50,
          51
        ]
      ]
    ],
    "entry": [
      [
        20,
        7
      ],
      [
        21,
        7
      ]
    ],
    "posts": [
      [
        13,
        11
      ],
      [
        29,
        12
      ],
      [
        14,
        19
      ],
      [
        33,
        20
      ],
      [
        45,
        16
      ],
      [
        55,
        19
      ],
      [
        65,
        16
      ],
      [
        75,
        11
      ],
      [
        79,
        25
      ],
      [
        74,
        34
      ],
      [
        13,
        31
      ],
      [
        19,
        36
      ],
      [
        13,
        46
      ],
      [
        20,
        51
      ],
      [
        29,
        46
      ],
      [
        37,
        51
      ],
      [
        48,
        47
      ],
      [
        55,
        53
      ],
      [
        63,
        47
      ],
      [
        64,
        57
      ],
      [
        75,
        45
      ],
      [
        80,
        56
      ],
      [
        47,
        65
      ],
      [
        55,
        71
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        11,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        35,
        9,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        11,
        21,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        34,
        21,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        42,
        14,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        60,
        21,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        72,
        9,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        82,
        37,
        "storage",
        "pack4:057"
      ],
      [
        11,
        26,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        22,
        40,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        11,
        53,
        "service-bench",
        "pack4:058"
      ],
      [
        27,
        45,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        40,
        53,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        45,
        45,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        67,
        59,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        82,
        43,
        "storage",
        "pack4:057"
      ],
      [
        72,
        58,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        45,
        63,
        "service-bench",
        "pack4:058"
      ],
      [
        57,
        74,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        25,
        10,
        "unlit-lantern"
      ],
      [
        51,
        14,
        "unlit-lantern"
      ],
      [
        81,
        13,
        "unlit-lantern"
      ],
      [
        16,
        40,
        "unlit-lantern"
      ],
      [
        34,
        53,
        "unlit-lantern"
      ],
      [
        60,
        48,
        "unlit-lantern"
      ],
      [
        79,
        48,
        "unlit-lantern"
      ],
      [
        52,
        68,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northern arrival court",
        "uses": [
          "square",
          "service-counter"
        ],
        "bounds": {
          "x0": 10,
          "z0": 8,
          "x1": 37,
          "z1": 22
        },
        "target": [
          23,
          16
        ]
      },
      {
        "name": "Long lantern arcade",
        "uses": [
          "public-circulation",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 39,
          "z0": 13,
          "x1": 69,
          "z1": 22
        },
        "target": [
          54,
          17
        ]
      },
      {
        "name": "East canopy market",
        "uses": [
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 71,
          "z0": 8,
          "x1": 83,
          "z1": 39
        },
        "target": [
          78,
          29
        ]
      },
      {
        "name": "West grove market",
        "uses": [
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 10,
          "z0": 24,
          "x1": 23,
          "z1": 54
        },
        "target": [
          17,
          44
        ]
      },
      {
        "name": "West return arcade",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 25,
          "z0": 44,
          "x1": 42,
          "z1": 54
        },
        "target": [
          34,
          49
        ]
      },
      {
        "name": "Southern exchange",
        "uses": [
          "square",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 44,
          "z0": 44,
          "x1": 69,
          "z1": 60
        },
        "target": [
          56,
          51
        ]
      },
      {
        "name": "East return court",
        "uses": [
          "vendor-stalls",
          "storage"
        ],
        "bounds": {
          "x0": 71,
          "z0": 41,
          "x1": 83,
          "z1": 60
        },
        "target": [
          78,
          54
        ]
      },
      {
        "name": "Tailward rest pavilion",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 44,
          "z0": 62,
          "x1": 58,
          "z1": 75
        },
        "target": [
          51,
          70
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "square",
        "double entrance"
      ],
      [
        "square",
        "public-circulation",
        "north arcade"
      ],
      [
        "public-circulation",
        "vendor-stalls",
        "east portal"
      ],
      [
        "square",
        "vendor-stalls",
        "west portal"
      ],
      [
        "vendor-stalls",
        "public-circulation",
        "western return"
      ],
      [
        "public-circulation",
        "square",
        "southern portal"
      ],
      [
        "vendor-stalls",
        "square",
        "east return"
      ],
      [
        "square",
        "public-circulation",
        "rest pavilion"
      ]
    ],
    "signature": "A deliberately asymmetric eight-court loop around a broad preserved forest clearing, with north trading courts, unequal long lateral wings and a south rest pavilion.",
    "windows": [
      [
        9,
        12
      ],
      [
        9,
        17
      ],
      [
        9,
        22
      ],
      [
        12,
        7
      ],
      [
        17,
        7
      ],
      [
        27,
        7
      ],
      [
        27,
        23
      ],
      [
        32,
        7
      ],
      [
        32,
        23
      ],
      [
        37,
        7
      ],
      [
        37,
        23
      ],
      [
        42,
        12
      ],
      [
        42,
        23
      ],
      [
        47,
        12
      ],
      [
        47,
        23
      ],
      [
        52,
        12
      ],
      [
        52,
        23
      ],
      [
        57,
        12
      ],
      [
        57,
        23
      ],
      [
        62,
        12
      ],
      [
        62,
        23
      ],
      [
        67,
        12
      ],
      [
        67,
        23
      ],
      [
        70,
        27
      ],
      [
        70,
        32
      ],
      [
        70,
        37
      ],
      [
        72,
        7
      ],
      [
        77,
        7
      ],
      [
        82,
        7
      ],
      [
        84,
        12
      ],
      [
        84,
        17
      ],
      [
        84,
        22
      ],
      [
        84,
        27
      ],
      [
        84,
        32
      ],
      [
        84,
        37
      ],
      [
        9,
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
        9,
        42
      ],
      [
        9,
        47
      ],
      [
        9,
        52
      ],
      [
        12,
        55
      ],
      [
        17,
        55
      ],
      [
        22,
        55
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
        24,
        37
      ],
      [
        24,
        42
      ],
      [
        27,
        43
      ],
      [
        27,
        55
      ],
      [
        32,
        43
      ],
      [
        32,
        55
      ],
      [
        37,
        43
      ],
      [
        37,
        55
      ],
      [
        42,
        43
      ],
      [
        42,
        55
      ],
      [
        43,
        57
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
        57,
        43
      ],
      [
        62,
        43
      ],
      [
        62,
        61
      ],
      [
        67,
        43
      ],
      [
        67,
        61
      ],
      [
        70,
        42
      ],
      [
        72,
        61
      ],
      [
        77,
        61
      ],
      [
        82,
        61
      ],
      [
        84,
        42
      ],
      [
        84,
        47
      ],
      [
        84,
        52
      ],
      [
        84,
        57
      ],
      [
        43,
        62
      ],
      [
        43,
        67
      ],
      [
        43,
        72
      ],
      [
        47,
        76
      ],
      [
        52,
        76
      ],
      [
        57,
        76
      ],
      [
        59,
        62
      ],
      [
        59,
        67
      ],
      [
        59,
        72
      ]
    ]
  },
  {
    "category": "bookshop",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 4,
    "title": "Wispfolio Forked Archive",
    "extents": {
      "x": 61,
      "y": 10,
      "z": 57
    },
    "parts": [
      [
        21,
        4,
        38,
        19
      ],
      [
        6,
        19,
        49,
        27
      ],
      [
        6,
        27,
        20,
        45
      ],
      [
        33,
        27,
        49,
        38
      ],
      [
        33,
        38,
        55,
        49
      ],
      [
        20,
        37,
        33,
        45
      ]
    ],
    "partitions": [
      [
        "z",
        19,
        21,
        38,
        [
          29,
          30
        ]
      ],
      [
        "z",
        27,
        6,
        20,
        [
          12,
          13
        ]
      ],
      [
        "z",
        27,
        33,
        49,
        [
          40,
          41
        ]
      ],
      [
        "z",
        38,
        33,
        49,
        [
          40,
          41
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
        33,
        38,
        45,
        [
          42,
          43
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
        25,
        8
      ],
      [
        34,
        13
      ],
      [
        11,
        23
      ],
      [
        25,
        23
      ],
      [
        44,
        23
      ],
      [
        10,
        33
      ],
      [
        16,
        41
      ],
      [
        37,
        32
      ],
      [
        46,
        34
      ],
      [
        38,
        43
      ],
      [
        49,
        44
      ],
      [
        25,
        39
      ],
      [
        28,
        43
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        23,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        36,
        8,
        "book-display",
        "pack5:087"
      ],
      [
        8,
        21,
        "bookshelves",
        "pack4:057"
      ],
      [
        47,
        21,
        "book-display",
        "pack5:087"
      ],
      [
        8,
        29,
        "reading-desk",
        "pack4:059"
      ],
      [
        18,
        43,
        "bookshelves",
        "pack4:057"
      ],
      [
        35,
        29,
        "reading-bench",
        "pack4:058"
      ],
      [
        47,
        36,
        "bookshelves",
        "pack4:057"
      ],
      [
        35,
        47,
        "archive",
        "pack4:057"
      ],
      [
        53,
        47,
        "reading-desk",
        "pack4:059"
      ],
      [
        22,
        43,
        "archive",
        "pack4:057"
      ],
      [
        30,
        39,
        "catalogue",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        33,
        6,
        "unlit-lantern"
      ],
      [
        32,
        23,
        "unlit-lantern"
      ],
      [
        15,
        35,
        "unlit-lantern"
      ],
      [
        44,
        30,
        "unlit-lantern"
      ],
      [
        45,
        46,
        "unlit-lantern"
      ],
      [
        26,
        44,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front folio chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 22,
          "z0": 5,
          "x1": 37,
          "z1": 18
        },
        "target": [
          30,
          12
        ]
      },
      {
        "name": "Transverse catalogue gallery",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 7,
          "z0": 20,
          "x1": 48,
          "z1": 26
        },
        "target": [
          32,
          24
        ]
      },
      {
        "name": "Western quiet reading wing",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 7,
          "z0": 28,
          "x1": 19,
          "z1": 44
        },
        "target": [
          13,
          36
        ]
      },
      {
        "name": "Eastern illuminated reading room",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 34,
          "z0": 28,
          "x1": 48,
          "z1": 37
        },
        "target": [
          41,
          32
        ]
      },
      {
        "name": "Rear extended archive",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 34,
          "z0": 39,
          "x1": 54,
          "z1": 48
        },
        "target": [
          45,
          42
        ]
      },
      {
        "name": "Covered manuscript bridge",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 21,
          "z0": 38,
          "x1": 32,
          "z1": 44
        },
        "target": [
          27,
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
        "bookshelves",
        "double portal"
      ],
      [
        "bookshelves",
        "reading-area",
        "western portal"
      ],
      [
        "bookshelves",
        "reading-area",
        "eastern portal"
      ],
      [
        "reading-area",
        "archive",
        "east rear portal"
      ],
      [
        "reading-area",
        "archive",
        "west rear portal"
      ],
      [
        "archive",
        "archive",
        "bridge portal"
      ]
    ],
    "signature": "A forked library around an open grove, with transverse catalogue gallery, unequal reading wings and a covered manuscript bridge returning to a wider rear archive.",
    "windows": [
      [
        21,
        7
      ],
      [
        21,
        12
      ],
      [
        21,
        17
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
        38,
        7
      ],
      [
        38,
        12
      ],
      [
        38,
        17
      ],
      [
        6,
        22
      ],
      [
        6,
        27
      ],
      [
        7,
        19
      ],
      [
        12,
        19
      ],
      [
        17,
        19
      ],
      [
        22,
        27
      ],
      [
        27,
        27
      ],
      [
        32,
        27
      ],
      [
        42,
        19
      ],
      [
        47,
        19
      ],
      [
        49,
        22
      ],
      [
        49,
        27
      ],
      [
        6,
        32
      ],
      [
        6,
        37
      ],
      [
        6,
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
        32
      ],
      [
        33,
        32
      ],
      [
        49,
        32
      ],
      [
        49,
        37
      ],
      [
        33,
        47
      ],
      [
        37,
        49
      ],
      [
        42,
        49
      ],
      [
        47,
        49
      ],
      [
        52,
        38
      ],
      [
        52,
        49
      ],
      [
        55,
        42
      ],
      [
        55,
        47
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










export function getEn21Buildings(){return SPECS.map(build);}
