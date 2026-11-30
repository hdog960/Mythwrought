// EN12 original crescent market and bridge scriptorium, full-deck plans.
const SPECS=[
  {
    "category": "market-square",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Sundial Crescent Exchange",
    "extents": {
      "x": 55,
      "y": 10,
      "z": 51
    },
    "parts": [
      [
        3,
        3,
        14,
        39
      ],
      [
        14,
        29,
        42,
        39
      ],
      [
        39,
        16,
        49,
        31
      ],
      [
        14,
        3,
        28,
        12
      ]
    ],
    "partitions": [
      [
        "x",
        14,
        3,
        12,
        [
          7,
          8
        ]
      ],
      [
        "z",
        29,
        3,
        14,
        [
          8,
          9
        ]
      ],
      [
        "x",
        39,
        29,
        31,
        [
          29,
          30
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
    "windows": [
      [
        5,
        3
      ],
      [
        12,
        3
      ],
      [
        3,
        10
      ],
      [
        3,
        20
      ],
      [
        3,
        31
      ],
      [
        14,
        16
      ],
      [
        14,
        24
      ],
      [
        28,
        6
      ],
      [
        22,
        12
      ],
      [
        3,
        37
      ],
      [
        20,
        29
      ],
      [
        28,
        29
      ],
      [
        35,
        29
      ],
      [
        49,
        20
      ],
      [
        49,
        27
      ],
      [
        39,
        19
      ],
      [
        45,
        16
      ],
      [
        20,
        39
      ],
      [
        32,
        39
      ],
      [
        40,
        39
      ]
    ],
    "posts": [
      [
        7,
        6
      ],
      [
        10,
        16
      ],
      [
        7,
        25
      ],
      [
        8,
        35
      ],
      [
        19,
        34
      ],
      [
        28,
        35
      ],
      [
        36,
        35
      ],
      [
        44,
        20
      ],
      [
        45,
        27
      ],
      [
        20,
        7
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        10,
        9,
        "vendor-counter",
        "pack5:086"
      ],
      [
        6,
        19,
        "vendor-display",
        "pack5:087"
      ],
      [
        10,
        26,
        "vendor-table",
        "pack4:059"
      ],
      [
        24,
        34,
        "vendor-table",
        "pack4:059"
      ],
      [
        32,
        33,
        "vendor-counter",
        "pack5:086"
      ],
      [
        43,
        24,
        "vendor-display",
        "pack5:087"
      ],
      [
        21,
        8,
        "market-records",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        11,
        "unlit-lantern"
      ],
      [
        17,
        35,
        "unlit-lantern"
      ],
      [
        46,
        29,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long shaded merchant street",
        "uses": [
          "square",
          "public-circulation",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 4,
          "x1": 13,
          "z0": 4,
          "z1": 28
        },
        "target": [
          8,
          18
        ]
      },
      {
        "name": "Northern records spur",
        "uses": [
          "records"
        ],
        "bounds": {
          "x0": 15,
          "x1": 27,
          "z0": 4,
          "z1": 11
        },
        "target": [
          22,
          7
        ]
      },
      {
        "name": "South caravan exchange arcade",
        "uses": [
          "exchange"
        ],
        "bounds": {
          "x0": 4,
          "x1": 38,
          "z0": 30,
          "z1": 38
        },
        "target": [
          23,
          35
        ]
      },
      {
        "name": "East spice pavilion",
        "uses": [
          "produce"
        ],
        "bounds": {
          "x0": 40,
          "x1": 48,
          "z0": 17,
          "z1": 28
        },
        "target": [
          44,
          22
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "double entry"
      ],
      [
        "public-circulation",
        "records",
        "east double portal"
      ],
      [
        "public-circulation",
        "exchange",
        "south double portal"
      ],
      [
        "exchange",
        "produce",
        "east portal"
      ]
    ],
    "signature": "Long narrow market street turns east across a wide rear arcade and north into an independent spice pavilion, leaving a large open courtyard recess."
  },
  {
    "category": "bookshop",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 1,
    "title": "Ivyfolio Lantern-Bridge Scriptorium",
    "extents": {
      "x": 42,
      "y": 10,
      "z": 36
    },
    "parts": [
      [
        3,
        3,
        12,
        25
      ],
      [
        12,
        14,
        28,
        21
      ],
      [
        28,
        9,
        38,
        30
      ]
    ],
    "partitions": [
      [
        "x",
        12,
        14,
        21,
        [
          17,
          18
        ]
      ],
      [
        "x",
        28,
        14,
        21,
        [
          17,
          18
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
    "windows": [
      [
        5,
        3
      ],
      [
        10,
        3
      ],
      [
        3,
        8
      ],
      [
        3,
        17
      ],
      [
        3,
        22
      ],
      [
        12,
        8
      ],
      [
        12,
        24
      ],
      [
        17,
        14
      ],
      [
        23,
        14
      ],
      [
        17,
        21
      ],
      [
        23,
        21
      ],
      [
        28,
        11
      ],
      [
        38,
        13
      ],
      [
        38,
        24
      ],
      [
        28,
        26
      ],
      [
        32,
        30
      ],
      [
        36,
        30
      ]
    ],
    "posts": [
      [
        6,
        8
      ],
      [
        9,
        14
      ],
      [
        7,
        22
      ],
      [
        20,
        17
      ],
      [
        32,
        12
      ],
      [
        34,
        20
      ],
      [
        32,
        26
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        6,
        11,
        "service-counter",
        "pack5:086"
      ],
      [
        9,
        19,
        "book-display",
        "pack5:087"
      ],
      [
        18,
        19,
        "reading-bench",
        "pack4:058"
      ],
      [
        35,
        15,
        "bookshelf",
        "pack5:087"
      ],
      [
        32,
        24,
        "copying-table",
        "pack4:059"
      ],
      [
        35,
        27,
        "archive-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        9,
        9,
        "unlit-lantern"
      ],
      [
        35,
        22,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Western folio salon",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 4,
          "x1": 11,
          "z0": 4,
          "z1": 24
        },
        "target": [
          7,
          10
        ]
      },
      {
        "name": "Sheltered transverse reading bridge",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 13,
          "x1": 27,
          "z0": 15,
          "z1": 20
        },
        "target": [
          24,
          17
        ]
      },
      {
        "name": "Eastern scriptorium and archive",
        "uses": [
          "copying",
          "archive"
        ],
        "bounds": {
          "x0": 29,
          "x1": 37,
          "z0": 10,
          "z1": 29
        },
        "target": [
          33,
          18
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
        "reading-area",
        "east double portal"
      ],
      [
        "reading-area",
        "copying",
        "east double portal"
      ]
    ],
    "signature": "Two parallel long halls linked only by a narrow covered reading bridge, with two deep opposing open recesses and uneven longitudinal ends."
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










export function getEn12Buildings(){return SPECS.map(build);}
