// EN07 original market and bookshop plans; exact EN06 coordinate compiler retained, no stacked roof ridges.
const SPECS=[
  {
    "category": "market-square",
    "biome": "temperate",
    "size": "large",
    "variation": 2,
    "title": "Alderbrook Lanternring Market",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 61
    },
    "parts": [
      [
        4,
        3,
        66,
        12
      ],
      [
        4,
        12,
        15,
        44
      ],
      [
        53,
        12,
        66,
        48
      ],
      [
        14,
        35,
        28,
        47
      ],
      [
        42,
        38,
        55,
        50
      ],
      [
        25,
        45,
        44,
        57
      ],
      [
        28,
        7,
        43,
        20
      ],
      [
        23,
        47,
        27,
        52
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        4,
        15,
        [
          9,
          10
        ]
      ],
      [
        "z",
        12,
        53,
        66,
        [
          59,
          60
        ]
      ],
      [
        "x",
        15,
        35,
        44,
        [
          39,
          40
        ]
      ],
      [
        "x",
        53,
        38,
        48,
        [
          42,
          43
        ]
      ],
      [
        "z",
        45,
        25,
        28,
        [
          26,
          27
        ]
      ],
      [
        "x",
        44,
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
        19,
        3
      ],
      [
        20,
        3
      ]
    ],
    "windows": [
      [
        8,
        3
      ],
      [
        24,
        3
      ],
      [
        48,
        3
      ],
      [
        62,
        3
      ],
      [
        4,
        20
      ],
      [
        4,
        32
      ],
      [
        15,
        25
      ],
      [
        66,
        20
      ],
      [
        66,
        35
      ],
      [
        53,
        27
      ],
      [
        18,
        35
      ],
      [
        28,
        40
      ],
      [
        42,
        42
      ],
      [
        66,
        46
      ],
      [
        50,
        50
      ],
      [
        25,
        55
      ],
      [
        44,
        54
      ],
      [
        33,
        57
      ],
      [
        40,
        57
      ],
      [
        32,
        20
      ],
      [
        40,
        20
      ]
    ],
    "posts": [
      [
        8,
        7
      ],
      [
        23,
        8
      ],
      [
        49,
        7
      ],
      [
        62,
        9
      ],
      [
        8,
        21
      ],
      [
        12,
        39
      ],
      [
        57,
        23
      ],
      [
        62,
        40
      ],
      [
        19,
        40
      ],
      [
        48,
        44
      ],
      [
        30,
        51
      ],
      [
        40,
        53
      ],
      [
        32,
        16
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        12,
        8,
        "vendor-stall",
        "pack5:086"
      ],
      [
        22,
        6,
        "vendor-display",
        "pack5:087"
      ],
      [
        50,
        9,
        "vendor-stall",
        "pack5:086"
      ],
      [
        8,
        26,
        "vendor-display",
        "pack5:087"
      ],
      [
        59,
        29,
        "vendor-stall",
        "pack5:086"
      ],
      [
        19,
        43,
        "vendor-table",
        "pack4:059"
      ],
      [
        48,
        46,
        "vendor-table",
        "pack4:059"
      ],
      [
        32,
        53,
        "market-records",
        "pack4:057"
      ],
      [
        37,
        16,
        "public-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        18,
        7,
        "unlit-lantern"
      ],
      [
        58,
        41,
        "unlit-lantern"
      ],
      [
        34,
        52,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North covered market street",
        "uses": [
          "square",
          "public-circulation",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 5,
          "x1": 65,
          "z0": 4,
          "z1": 11
        },
        "target": [
          20,
          8
        ]
      },
      {
        "name": "West craft arcade",
        "uses": [
          "west-stalls"
        ],
        "bounds": {
          "x0": 5,
          "x1": 14,
          "z0": 13,
          "z1": 34
        },
        "target": [
          10,
          28
        ]
      },
      {
        "name": "East produce arcade",
        "uses": [
          "east-stalls"
        ],
        "bounds": {
          "x0": 54,
          "x1": 65,
          "z0": 13,
          "z1": 37
        },
        "target": [
          60,
          32
        ]
      },
      {
        "name": "West covered exchange wing",
        "uses": [
          "exchange"
        ],
        "bounds": {
          "x0": 16,
          "x1": 27,
          "z0": 36,
          "z1": 44
        },
        "target": [
          23,
          39
        ]
      },
      {
        "name": "East covered vendor wing",
        "uses": [
          "produce"
        ],
        "bounds": {
          "x0": 43,
          "x1": 52,
          "z0": 39,
          "z1": 49
        },
        "target": [
          49,
          43
        ]
      },
      {
        "name": "South records hall",
        "uses": [
          "records"
        ],
        "bounds": {
          "x0": 26,
          "x1": 43,
          "z0": 51,
          "z1": 56
        },
        "target": [
          35,
          54
        ]
      },
      {
        "name": "Central sheltered meeting spur",
        "uses": [
          "meeting"
        ],
        "bounds": {
          "x0": 29,
          "x1": 42,
          "z0": 13,
          "z1": 19
        },
        "target": [
          35,
          17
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
        "west arcade portal"
      ],
      [
        "public-circulation",
        "east-stalls",
        "east arcade portal"
      ],
      [
        "public-circulation",
        "meeting",
        "open central spur"
      ],
      [
        "west-stalls",
        "exchange",
        "west return portal"
      ],
      [
        "east-stalls",
        "produce",
        "east return portal"
      ],
      [
        "exchange",
        "records",
        "south west portal"
      ],
      [
        "produce",
        "records",
        "south east portal"
      ]
    ],
    "signature": "Long covered market ring encircling a genuine open-air court, with inward meeting spur and offset southwest and southeast return wings. Flat single-layer roof surfaces; no stacked ridge claims."
  },
  {
    "category": "bookshop",
    "biome": "desert",
    "size": "large",
    "variation": 1,
    "title": "Sunvault Offset Scroll Caravanserai",
    "extents": {
      "x": 76,
      "y": 10,
      "z": 54
    },
    "parts": [
      [
        3,
        3,
        23,
        17
      ],
      [
        19,
        11,
        38,
        24
      ],
      [
        34,
        3,
        53,
        15
      ],
      [
        49,
        12,
        71,
        26
      ],
      [
        30,
        24,
        43,
        37
      ],
      [
        9,
        31,
        34,
        47
      ],
      [
        40,
        34,
        65,
        49
      ]
    ],
    "partitions": [
      [
        "x",
        23,
        11,
        17,
        [
          13,
          14
        ]
      ],
      [
        "x",
        34,
        11,
        15,
        [
          12,
          13
        ]
      ],
      [
        "x",
        49,
        12,
        15,
        [
          13,
          14
        ]
      ],
      [
        "z",
        24,
        30,
        38,
        [
          32,
          33
        ]
      ],
      [
        "x",
        30,
        31,
        37,
        [
          33,
          34
        ]
      ],
      [
        "x",
        43,
        34,
        37,
        [
          35,
          36
        ]
      ]
    ],
    "entry": [
      [
        12,
        3
      ],
      [
        13,
        3
      ]
    ],
    "windows": [
      [
        6,
        3
      ],
      [
        20,
        3
      ],
      [
        3,
        8
      ],
      [
        3,
        14
      ],
      [
        10,
        17
      ],
      [
        25,
        24
      ],
      [
        37,
        3
      ],
      [
        49,
        3
      ],
      [
        39,
        15
      ],
      [
        71,
        16
      ],
      [
        71,
        23
      ],
      [
        58,
        26
      ],
      [
        30,
        28
      ],
      [
        43,
        29
      ],
      [
        9,
        36
      ],
      [
        9,
        44
      ],
      [
        18,
        47
      ],
      [
        32,
        47
      ],
      [
        65,
        39
      ],
      [
        65,
        46
      ],
      [
        47,
        49
      ],
      [
        58,
        49
      ]
    ],
    "posts": [
      [
        7,
        7
      ],
      [
        20,
        7
      ],
      [
        25,
        16
      ],
      [
        31,
        20
      ],
      [
        38,
        7
      ],
      [
        49,
        8
      ],
      [
        55,
        17
      ],
      [
        67,
        20
      ],
      [
        34,
        29
      ],
      [
        40,
        32
      ],
      [
        13,
        35
      ],
      [
        24,
        41
      ],
      [
        30,
        44
      ],
      [
        46,
        39
      ],
      [
        61,
        45
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        9,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        16,
        10,
        "scroll-display",
        "pack5:087"
      ],
      [
        27,
        18,
        "bookshelf",
        "pack5:087"
      ],
      [
        43,
        8,
        "book-display",
        "pack5:087"
      ],
      [
        57,
        19,
        "reading-bench",
        "pack4:058"
      ],
      [
        35,
        28,
        "reading-table",
        "pack4:059"
      ],
      [
        14,
        41,
        "archive-shelf",
        "pack5:087"
      ],
      [
        52,
        42,
        "restoration-table",
        "pack4:059"
      ],
      [
        60,
        46,
        "scroll-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        6,
        "unlit-lantern"
      ],
      [
        35,
        32,
        "unlit-lantern"
      ],
      [
        55,
        45,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Caravan arrival folio salon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 22,
          "z0": 4,
          "z1": 16
        },
        "target": [
          13,
          9
        ]
      },
      {
        "name": "Offset manuscript gallery",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 24,
          "x1": 33,
          "z0": 12,
          "z1": 23
        },
        "target": [
          29,
          17
        ]
      },
      {
        "name": "North illuminated script gallery",
        "uses": [
          "script-gallery"
        ],
        "bounds": {
          "x0": 35,
          "x1": 48,
          "z0": 4,
          "z1": 14
        },
        "target": [
          42,
          10
        ]
      },
      {
        "name": "East shaded reading pavilion",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 50,
          "x1": 70,
          "z0": 13,
          "z1": 25
        },
        "target": [
          60,
          20
        ]
      },
      {
        "name": "Central transfer passage",
        "uses": [
          "transfer"
        ],
        "bounds": {
          "x0": 31,
          "x1": 42,
          "z0": 25,
          "z1": 33
        },
        "target": [
          36,
          30
        ]
      },
      {
        "name": "West dry manuscript archive",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 10,
          "x1": 29,
          "z0": 32,
          "z1": 46
        },
        "target": [
          22,
          40
        ]
      },
      {
        "name": "Southeast conservation hall",
        "uses": [
          "conservation"
        ],
        "bounds": {
          "x0": 44,
          "x1": 64,
          "z0": 35,
          "z1": 48
        },
        "target": [
          54,
          43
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
        "bookshelves",
        "offset double opening"
      ],
      [
        "bookshelves",
        "script-gallery",
        "north opening"
      ],
      [
        "script-gallery",
        "reading-area",
        "east opening"
      ],
      [
        "bookshelves",
        "transfer",
        "south portal"
      ],
      [
        "transfer",
        "archive",
        "west archive opening"
      ],
      [
        "transfer",
        "conservation",
        "east conservation opening"
      ]
    ],
    "signature": "Wide zigzag caravan-facing sequence of offset galleries with two remote rear archive wings and open recesses. Single-layer roof surfaces, no stacked roof tile ridge."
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
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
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





export function getEn07Buildings(){return SPECS.map(build);}
