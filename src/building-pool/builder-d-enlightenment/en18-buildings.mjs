// EN18 isolated original architectures using unchanged EN17 full-deck compiler.
const SPECS=[
  {
    "category": "market-square",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Mossarch Lantern Exchange",
    "extents": {
      "x": 65,
      "y": 10,
      "z": 52
    },
    "parts": [
      [
        21,
        3,
        39,
        14
      ],
      [
        13,
        14,
        49,
        22
      ],
      [
        4,
        22,
        24,
        39
      ],
      [
        24,
        28,
        42,
        36
      ],
      [
        42,
        22,
        59,
        44
      ]
    ],
    "partitions": [
      [
        "z",
        14,
        21,
        39,
        [
          29,
          30
        ]
      ],
      [
        "z",
        22,
        13,
        24,
        [
          17,
          18
        ]
      ],
      [
        "z",
        22,
        42,
        49,
        [
          45,
          46
        ]
      ],
      [
        "x",
        24,
        28,
        36,
        [
          31,
          32
        ]
      ],
      [
        "x",
        42,
        28,
        36,
        [
          31,
          32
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
    "posts": [
      [
        25,
        7
      ],
      [
        35,
        9
      ],
      [
        20,
        18
      ],
      [
        31,
        18
      ],
      [
        44,
        18
      ],
      [
        9,
        27
      ],
      [
        18,
        34
      ],
      [
        29,
        32
      ],
      [
        36,
        33
      ],
      [
        47,
        27
      ],
      [
        54,
        31
      ],
      [
        48,
        39
      ],
      [
        54,
        40
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        24,
        5,
        "service-counter",
        "pack5:086"
      ],
      [
        35,
        11,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        18,
        19,
        "vendor-stalls",
        "pack5:087"
      ],
      [
        22,
        17,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        8,
        25,
        "display",
        "pack5:087"
      ],
      [
        12,
        35,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        30,
        34,
        "service-bench",
        "pack4:058"
      ],
      [
        44,
        25,
        "vendor-stalls",
        "pack4:059"
      ],
      [
        56,
        26,
        "display",
        "pack5:087"
      ],
      [
        45,
        40,
        "storage",
        "pack4:057"
      ],
      [
        57,
        41,
        "vendor-stalls",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        33,
        5,
        "unlit-lantern"
      ],
      [
        38,
        19,
        "unlit-lantern"
      ],
      [
        10,
        31,
        "unlit-lantern"
      ],
      [
        33,
        30,
        "unlit-lantern"
      ],
      [
        52,
        36,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North lantern arrival",
        "uses": [
          "service-counter"
        ],
        "bounds": {
          "x0": 22,
          "z0": 4,
          "x1": 38,
          "z1": 13
        },
        "target": [
          30,
          8
        ]
      },
      {
        "name": "Broad central exchange",
        "uses": [
          "square",
          "public-circulation"
        ],
        "bounds": {
          "x0": 14,
          "z0": 15,
          "x1": 48,
          "z1": 21
        },
        "target": [
          31,
          20
        ]
      },
      {
        "name": "Western stall court",
        "uses": [
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 5,
          "z0": 23,
          "x1": 23,
          "z1": 38
        },
        "target": [
          16,
          29
        ]
      },
      {
        "name": "Southern covered market link",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 25,
          "z0": 29,
          "x1": 41,
          "z1": 35
        },
        "target": [
          33,
          33
        ]
      },
      {
        "name": "Eastern merchant hall",
        "uses": [
          "vendor-stalls",
          "storage"
        ],
        "bounds": {
          "x0": 43,
          "z0": 23,
          "x1": 58,
          "z1": 43
        },
        "target": [
          51,
          33
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "service-counter",
        "double entrance"
      ],
      [
        "service-counter",
        "square",
        "double portal"
      ],
      [
        "square",
        "vendor-stalls",
        "west and east portals"
      ],
      [
        "vendor-stalls",
        "public-circulation",
        "covered return link"
      ]
    ],
    "signature": "A compact lantern gate opens into a broad crosswise exchange, with two unequal lateral merchant courts connected again by a narrow southern bridge around an absent-ground courtyard.",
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
        22,
        3
      ],
      [
        32,
        3
      ],
      [
        37,
        3
      ],
      [
        39,
        7
      ],
      [
        39,
        12
      ],
      [
        13,
        17
      ],
      [
        17,
        14
      ],
      [
        27,
        22
      ],
      [
        32,
        22
      ],
      [
        37,
        22
      ],
      [
        42,
        14
      ],
      [
        47,
        14
      ],
      [
        49,
        17
      ],
      [
        4,
        27
      ],
      [
        4,
        32
      ],
      [
        4,
        37
      ],
      [
        7,
        22
      ],
      [
        7,
        39
      ],
      [
        12,
        22
      ],
      [
        12,
        39
      ],
      [
        17,
        39
      ],
      [
        22,
        39
      ],
      [
        24,
        27
      ],
      [
        24,
        37
      ],
      [
        27,
        28
      ],
      [
        27,
        36
      ],
      [
        32,
        28
      ],
      [
        32,
        36
      ],
      [
        37,
        28
      ],
      [
        37,
        36
      ],
      [
        42,
        27
      ],
      [
        42,
        37
      ],
      [
        42,
        42
      ],
      [
        47,
        44
      ],
      [
        52,
        22
      ],
      [
        52,
        44
      ],
      [
        57,
        22
      ],
      [
        57,
        44
      ],
      [
        59,
        27
      ],
      [
        59,
        32
      ],
      [
        59,
        37
      ],
      [
        59,
        42
      ]
    ]
  },
  {
    "category": "bookshop",
    "biome": "temperate",
    "size": "small",
    "variation": 4,
    "title": "Bramblepage Offset Reading House",
    "extents": {
      "x": 38,
      "y": 10,
      "z": 39
    },
    "parts": [
      [
        3,
        3,
        14,
        17
      ],
      [
        14,
        10,
        31,
        17
      ],
      [
        24,
        17,
        31,
        30
      ],
      [
        13,
        24,
        24,
        34
      ]
    ],
    "partitions": [
      [
        "x",
        14,
        10,
        17,
        [
          12,
          13
        ]
      ],
      [
        "z",
        17,
        24,
        31,
        [
          27,
          28
        ]
      ],
      [
        "x",
        24,
        24,
        30,
        [
          26,
          27
        ]
      ]
    ],
    "entry": [
      [
        7,
        3
      ],
      [
        8,
        3
      ]
    ],
    "posts": [
      [
        6,
        7
      ],
      [
        11,
        13
      ],
      [
        20,
        13
      ],
      [
        27,
        13
      ],
      [
        28,
        22
      ],
      [
        28,
        28
      ],
      [
        17,
        28
      ],
      [
        20,
        31
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        5,
        5,
        "service-counter",
        "pack5:086"
      ],
      [
        12,
        15,
        "bookshelves",
        "pack4:057"
      ],
      [
        18,
        12,
        "book-display",
        "pack5:087"
      ],
      [
        28,
        15,
        "catalog-table",
        "pack4:059"
      ],
      [
        26,
        20,
        "reading-desk",
        "pack4:059"
      ],
      [
        30,
        28,
        "bookshelves",
        "pack4:057"
      ],
      [
        15,
        26,
        "bookshelves",
        "pack4:057"
      ],
      [
        21,
        32,
        "reading-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        10,
        6,
        "unlit-lantern"
      ],
      [
        22,
        15,
        "unlit-lantern"
      ],
      [
        29,
        24,
        "unlit-lantern"
      ],
      [
        19,
        26,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Public folio room",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 4,
          "z0": 4,
          "x1": 13,
          "z1": 16
        },
        "target": [
          9,
          10
        ]
      },
      {
        "name": "East catalogue sleeve",
        "uses": [
          "catalogue"
        ],
        "bounds": {
          "x0": 15,
          "z0": 11,
          "x1": 30,
          "z1": 16
        },
        "target": [
          23,
          13
        ]
      },
      {
        "name": "Long window reading hall",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 25,
          "z0": 18,
          "x1": 30,
          "z1": 29
        },
        "target": [
          28,
          24
        ]
      },
      {
        "name": "Return archive room",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 14,
          "z0": 25,
          "x1": 23,
          "z1": 33
        },
        "target": [
          18,
          31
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
        "catalogue",
        "double portal"
      ],
      [
        "catalogue",
        "reading-area",
        "double portal"
      ],
      [
        "reading-area",
        "archive",
        "double portal"
      ]
    ],
    "signature": "An offset four-room reading house with a narrow eastward catalogue sleeve and south-facing reading wing returning west into a private archive.",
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
        17
      ],
      [
        12,
        3
      ],
      [
        12,
        17
      ],
      [
        14,
        7
      ],
      [
        17,
        10
      ],
      [
        17,
        17
      ],
      [
        22,
        10
      ],
      [
        22,
        17
      ],
      [
        27,
        10
      ],
      [
        31,
        12
      ],
      [
        31,
        17
      ],
      [
        24,
        22
      ],
      [
        27,
        30
      ],
      [
        31,
        22
      ],
      [
        31,
        27
      ],
      [
        13,
        27
      ],
      [
        13,
        32
      ],
      [
        17,
        24
      ],
      [
        17,
        34
      ],
      [
        22,
        24
      ],
      [
        22,
        34
      ],
      [
        24,
        32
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










export function getEn18Buildings(){return SPECS.map(build);}
