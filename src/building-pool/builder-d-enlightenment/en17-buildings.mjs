// EN17 original isolated architecture; full-deck compiler retained from EN16.
const SPECS=[
  {
    "category": "butcher",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Saffronshade Twin-Larder Provision Court",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 55
    },
    "parts": [
      [
        8,
        3,
        42,
        15
      ],
      [
        8,
        15,
        19,
        37
      ],
      [
        31,
        15,
        42,
        32
      ],
      [
        19,
        29,
        28,
        37
      ],
      [
        25,
        37,
        38,
        49
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        8,
        19,
        [
          13,
          14
        ]
      ],
      [
        "z",
        15,
        31,
        42,
        [
          35,
          36
        ]
      ],
      [
        "x",
        19,
        29,
        37,
        [
          32,
          33
        ]
      ],
      [
        "z",
        37,
        25,
        28,
        [
          26,
          27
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
        12,
        7
      ],
      [
        21,
        9
      ],
      [
        32,
        8
      ],
      [
        38,
        11
      ],
      [
        12,
        20
      ],
      [
        15,
        27
      ],
      [
        12,
        33
      ],
      [
        35,
        21
      ],
      [
        38,
        27
      ],
      [
        23,
        32
      ],
      [
        30,
        41
      ],
      [
        34,
        45
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        11,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        28,
        8,
        "provisions-display",
        "pack5:087"
      ],
      [
        10,
        23,
        "cutting-table",
        "pack4:059"
      ],
      [
        16,
        34,
        "preparation-table",
        "pack4:059"
      ],
      [
        35,
        18,
        "cold-storage",
        "pack4:057"
      ],
      [
        39,
        29,
        "provisions-display",
        "pack5:087"
      ],
      [
        22,
        34,
        "service-bench",
        "pack4:058"
      ],
      [
        28,
        45,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        17,
        6,
        "unlit-lantern"
      ],
      [
        13,
        25,
        "unlit-lantern"
      ],
      [
        40,
        20,
        "unlit-lantern"
      ],
      [
        35,
        40,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Broad caravan sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 9,
          "z0": 4,
          "x1": 41,
          "z1": 14
        },
        "target": [
          25,
          9
        ]
      },
      {
        "name": "Western cutting larder",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 9,
          "z0": 16,
          "x1": 18,
          "z1": 36
        },
        "target": [
          14,
          23
        ]
      },
      {
        "name": "Eastern cooling larder",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 32,
          "z0": 16,
          "x1": 41,
          "z1": 31
        },
        "target": [
          37,
          25
        ]
      },
      {
        "name": "Inner preparation link",
        "uses": [
          "preparation"
        ],
        "bounds": {
          "x0": 20,
          "z0": 30,
          "x1": 27,
          "z1": 36
        },
        "target": [
          24,
          33
        ]
      },
      {
        "name": "Rear offset stock hall",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 26,
          "z0": 38,
          "x1": 37,
          "z1": 48
        },
        "target": [
          32,
          44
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
        "butcher-workspace",
        "double portal"
      ],
      [
        "sales-floor",
        "cold-storage",
        "double portal"
      ],
      [
        "butcher-workspace",
        "preparation",
        "double portal"
      ],
      [
        "preparation",
        "storage",
        "double portal"
      ]
    ],
    "signature": "A broad caravan hall branches into two unequal cooled larders around a deep open-ground recess; the western preparation chain returns into a stepped rear stock hall.",
    "windows": [
      [
        8,
        7
      ],
      [
        8,
        12
      ],
      [
        12,
        3
      ],
      [
        17,
        3
      ],
      [
        22,
        3
      ],
      [
        22,
        15
      ],
      [
        27,
        3
      ],
      [
        27,
        15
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
        42,
        7
      ],
      [
        42,
        12
      ],
      [
        8,
        17
      ],
      [
        8,
        22
      ],
      [
        8,
        27
      ],
      [
        8,
        32
      ],
      [
        12,
        37
      ],
      [
        17,
        37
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
        31,
        17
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
        32,
        32
      ],
      [
        37,
        32
      ],
      [
        42,
        17
      ],
      [
        42,
        22
      ],
      [
        42,
        27
      ],
      [
        22,
        29
      ],
      [
        22,
        37
      ],
      [
        27,
        29
      ],
      [
        28,
        32
      ],
      [
        25,
        42
      ],
      [
        25,
        47
      ],
      [
        27,
        49
      ],
      [
        32,
        37
      ],
      [
        32,
        49
      ],
      [
        37,
        37
      ],
      [
        37,
        49
      ],
      [
        38,
        42
      ],
      [
        38,
        47
      ]
    ]
  },
  {
    "category": "bookshop",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Willowfolio Crooked Quill Library",
    "extents": {
      "x": 55,
      "y": 10,
      "z": 57
    },
    "parts": [
      [
        4,
        4,
        18,
        24
      ],
      [
        18,
        5,
        37,
        12
      ],
      [
        37,
        5,
        49,
        22
      ],
      [
        33,
        22,
        49,
        39
      ],
      [
        18,
        32,
        33,
        39
      ],
      [
        18,
        39,
        27,
        51
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        5,
        12,
        [
          8,
          9
        ]
      ],
      [
        "x",
        37,
        5,
        12,
        [
          8,
          9
        ]
      ],
      [
        "z",
        22,
        37,
        49,
        [
          42,
          43
        ]
      ],
      [
        "x",
        33,
        32,
        39,
        [
          35,
          36
        ]
      ],
      [
        "z",
        39,
        18,
        27,
        [
          22,
          23
        ]
      ]
    ],
    "entry": [
      [
        10,
        4
      ],
      [
        11,
        4
      ]
    ],
    "posts": [
      [
        8,
        9
      ],
      [
        14,
        12
      ],
      [
        9,
        19
      ],
      [
        23,
        8
      ],
      [
        32,
        9
      ],
      [
        41,
        10
      ],
      [
        45,
        17
      ],
      [
        38,
        27
      ],
      [
        45,
        34
      ],
      [
        25,
        35
      ],
      [
        22,
        44
      ],
      [
        24,
        48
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
        15,
        18,
        "bookshelves",
        "pack4:057"
      ],
      [
        27,
        9,
        "catalog-table",
        "pack4:059"
      ],
      [
        40,
        14,
        "book-display",
        "pack5:087"
      ],
      [
        46,
        19,
        "reading-desk",
        "pack4:059"
      ],
      [
        36,
        29,
        "bookshelves",
        "pack4:057"
      ],
      [
        46,
        36,
        "reading-bench",
        "pack4:058"
      ],
      [
        21,
        35,
        "archive",
        "pack4:057"
      ],
      [
        20,
        46,
        "reading-desk",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        12,
        7,
        "unlit-lantern"
      ],
      [
        28,
        7,
        "unlit-lantern"
      ],
      [
        44,
        7,
        "unlit-lantern"
      ],
      [
        43,
        30,
        "unlit-lantern"
      ],
      [
        25,
        42,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West public folio court",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 5,
          "z0": 5,
          "x1": 17,
          "z1": 23
        },
        "target": [
          11,
          15
        ]
      },
      {
        "name": "Narrow catalogue passage",
        "uses": [
          "catalogue"
        ],
        "bounds": {
          "x0": 19,
          "z0": 6,
          "x1": 36,
          "z1": 11
        },
        "target": [
          28,
          10
        ]
      },
      {
        "name": "East illuminated reading room",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 38,
          "z0": 6,
          "x1": 48,
          "z1": 21
        },
        "target": [
          44,
          13
        ]
      },
      {
        "name": "South-east stack salon",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 34,
          "z0": 23,
          "x1": 48,
          "z1": 38
        },
        "target": [
          41,
          32
        ]
      },
      {
        "name": "West archive bridge",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 19,
          "z0": 33,
          "x1": 32,
          "z1": 38
        },
        "target": [
          27,
          37
        ]
      },
      {
        "name": "Quiet southern study",
        "uses": [
          "private-study"
        ],
        "bounds": {
          "x0": 19,
          "z0": 40,
          "x1": 26,
          "z1": 50
        },
        "target": [
          23,
          46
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
        "bookshelves",
        "double portal"
      ],
      [
        "bookshelves",
        "archive",
        "double portal"
      ],
      [
        "archive",
        "private-study",
        "double portal"
      ]
    ],
    "signature": "A deliberately crooked six-room folio route curls around an open woodland recess, crossing a narrow upper catalogue passage before returning through a southern archive bridge into a quiet study.",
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
        4
      ],
      [
        7,
        24
      ],
      [
        12,
        24
      ],
      [
        17,
        4
      ],
      [
        17,
        24
      ],
      [
        18,
        17
      ],
      [
        18,
        22
      ],
      [
        22,
        5
      ],
      [
        22,
        12
      ],
      [
        27,
        5
      ],
      [
        27,
        12
      ],
      [
        32,
        5
      ],
      [
        32,
        12
      ],
      [
        37,
        5
      ],
      [
        37,
        17
      ],
      [
        42,
        5
      ],
      [
        47,
        5
      ],
      [
        49,
        7
      ],
      [
        49,
        12
      ],
      [
        49,
        17
      ],
      [
        49,
        22
      ],
      [
        33,
        27
      ],
      [
        37,
        39
      ],
      [
        42,
        39
      ],
      [
        47,
        39
      ],
      [
        49,
        27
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
        18,
        37
      ],
      [
        22,
        32
      ],
      [
        27,
        32
      ],
      [
        32,
        32
      ],
      [
        32,
        39
      ],
      [
        18,
        42
      ],
      [
        18,
        47
      ],
      [
        22,
        51
      ],
      [
        27,
        42
      ],
      [
        27,
        47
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










export function getEn17Buildings(){return SPECS.map(build);}
