// EN11 original provision court and script archive, full deck plans.
const SPECS=[
  {
    "category": "butcher",
    "biome": "temperate",
    "size": "small",
    "variation": 4,
    "title": "Willowknife Forked Provision Court",
    "extents": {
      "x": 37,
      "y": 10,
      "z": 35
    },
    "parts": [
      [
        4,
        3,
        32,
        11
      ],
      [
        4,
        11,
        13,
        26
      ],
      [
        23,
        11,
        32,
        24
      ],
      [
        10,
        22,
        22,
        31
      ]
    ],
    "partitions": [
      [
        "z",
        11,
        4,
        13,
        [
          8,
          9
        ]
      ],
      [
        "z",
        11,
        23,
        32,
        [
          27,
          28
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
        17,
        3
      ],
      [
        18,
        3
      ]
    ],
    "windows": [
      [
        7,
        3
      ],
      [
        15,
        3
      ],
      [
        25,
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
        32,
        7
      ],
      [
        4,
        16
      ],
      [
        4,
        23
      ],
      [
        13,
        17
      ],
      [
        32,
        16
      ],
      [
        23,
        17
      ],
      [
        26,
        24
      ],
      [
        10,
        29
      ],
      [
        22,
        28
      ],
      [
        14,
        31
      ],
      [
        19,
        31
      ]
    ],
    "posts": [
      [
        7,
        6
      ],
      [
        15,
        8
      ],
      [
        27,
        6
      ],
      [
        8,
        16
      ],
      [
        28,
        17
      ],
      [
        15,
        25
      ],
      [
        19,
        28
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        10,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        21,
        7,
        "meat-display",
        "pack5:087"
      ],
      [
        7,
        20,
        "cutting-table",
        "pack4:059"
      ],
      [
        29,
        20,
        "inspection-table",
        "pack4:059"
      ],
      [
        15,
        29,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        18,
        7,
        "unlit-lantern"
      ],
      [
        16,
        24,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Riverbank provision salon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "x1": 31,
          "z0": 4,
          "z1": 10
        },
        "target": [
          17,
          7
        ]
      },
      {
        "name": "West cutting arm",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 5,
          "x1": 12,
          "z0": 12,
          "z1": 25
        },
        "target": [
          8,
          19
        ]
      },
      {
        "name": "East inspection arm",
        "uses": [
          "inspection"
        ],
        "bounds": {
          "x0": 24,
          "x1": 31,
          "z0": 12,
          "z1": 23
        },
        "target": [
          27,
          14
        ]
      },
      {
        "name": "Offset stock chamber",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 14,
          "x1": 21,
          "z0": 23,
          "z1": 30
        },
        "target": [
          16,
          27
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
        "butcher-workspace",
        "west double portal"
      ],
      [
        "sales-floor",
        "inspection",
        "east double portal"
      ],
      [
        "butcher-workspace",
        "cold-storage",
        "rear double portal"
      ]
    ],
    "signature": "Wide crossbar provision salon with two unequal process arms and a sheltered offset stock pavilion, open central recess."
  },
  {
    "category": "bookshop",
    "biome": "mountain",
    "size": "large",
    "variation": 2,
    "title": "Slatefolio Terraced Script Archive",
    "extents": {
      "x": 77,
      "y": 10,
      "z": 66
    },
    "parts": [
      [
        4,
        3,
        26,
        18
      ],
      [
        22,
        14,
        44,
        27
      ],
      [
        39,
        4,
        66,
        17
      ],
      [
        62,
        14,
        72,
        36
      ],
      [
        32,
        25,
        47,
        45
      ],
      [
        9,
        39,
        34,
        56
      ],
      [
        43,
        43,
        69,
        61
      ]
    ],
    "partitions": [
      [
        "x",
        26,
        14,
        18,
        [
          15,
          16
        ]
      ],
      [
        "x",
        39,
        14,
        17,
        [
          15,
          16
        ]
      ],
      [
        "x",
        62,
        14,
        17,
        [
          15,
          16
        ]
      ],
      [
        "z",
        27,
        32,
        44,
        [
          36,
          37
        ]
      ],
      [
        "x",
        34,
        39,
        45,
        [
          42,
          43
        ]
      ],
      [
        "x",
        43,
        43,
        45,
        [
          44,
          45
        ]
      ]
    ],
    "entry": [
      [
        13,
        3
      ],
      [
        14,
        3
      ]
    ],
    "windows": [
      [
        7,
        3
      ],
      [
        23,
        3
      ],
      [
        4,
        9
      ],
      [
        4,
        15
      ],
      [
        11,
        18
      ],
      [
        30,
        27
      ],
      [
        43,
        4
      ],
      [
        59,
        4
      ],
      [
        66,
        8
      ],
      [
        72,
        21
      ],
      [
        72,
        30
      ],
      [
        67,
        36
      ],
      [
        32,
        33
      ],
      [
        47,
        32
      ],
      [
        9,
        44
      ],
      [
        9,
        52
      ],
      [
        18,
        56
      ],
      [
        30,
        56
      ],
      [
        69,
        49
      ],
      [
        69,
        57
      ],
      [
        49,
        61
      ],
      [
        61,
        61
      ]
    ],
    "posts": [
      [
        8,
        7
      ],
      [
        22,
        10
      ],
      [
        28,
        20
      ],
      [
        40,
        22
      ],
      [
        43,
        8
      ],
      [
        59,
        9
      ],
      [
        67,
        24
      ],
      [
        67,
        32
      ],
      [
        36,
        32
      ],
      [
        42,
        39
      ],
      [
        14,
        44
      ],
      [
        26,
        50
      ],
      [
        49,
        49
      ],
      [
        64,
        55
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        10,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        10,
        "folio-display",
        "pack5:087"
      ],
      [
        29,
        18,
        "bookshelf",
        "pack5:087"
      ],
      [
        50,
        10,
        "reading-bench",
        "pack4:058"
      ],
      [
        66,
        27,
        "reading-table",
        "pack4:059"
      ],
      [
        37,
        35,
        "copying-table",
        "pack4:059"
      ],
      [
        15,
        48,
        "archive-shelf",
        "pack5:087"
      ],
      [
        52,
        53,
        "restoration-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        15,
        7,
        "unlit-lantern"
      ],
      [
        40,
        39,
        "unlit-lantern"
      ],
      [
        60,
        55,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Slatepass entry folio hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "x1": 25,
          "z0": 4,
          "z1": 17
        },
        "target": [
          14,
          9
        ]
      },
      {
        "name": "Offset manuscript exchange",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 27,
          "x1": 38,
          "z0": 15,
          "z1": 26
        },
        "target": [
          32,
          21
        ]
      },
      {
        "name": "North script pavilion",
        "uses": [
          "script-gallery"
        ],
        "bounds": {
          "x0": 40,
          "x1": 61,
          "z0": 5,
          "z1": 16
        },
        "target": [
          52,
          11
        ]
      },
      {
        "name": "East sheltered reading wing",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 63,
          "x1": 71,
          "z0": 18,
          "z1": 35
        },
        "target": [
          67,
          28
        ]
      },
      {
        "name": "Central copying gallery",
        "uses": [
          "copying"
        ],
        "bounds": {
          "x0": 35,
          "x1": 42,
          "z0": 28,
          "z1": 41
        },
        "target": [
          39,
          34
        ]
      },
      {
        "name": "West archive",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 10,
          "x1": 31,
          "z0": 40,
          "z1": 55
        },
        "target": [
          23,
          47
        ]
      },
      {
        "name": "Southeast conservation pavilion",
        "uses": [
          "conservation"
        ],
        "bounds": {
          "x0": 48,
          "x1": 68,
          "z0": 44,
          "z1": 60
        },
        "target": [
          56,
          54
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
        "bookshelves",
        "offset east portal"
      ],
      [
        "bookshelves",
        "script-gallery",
        "north portal"
      ],
      [
        "script-gallery",
        "reading-area",
        "east portal"
      ],
      [
        "bookshelves",
        "copying",
        "south transfer"
      ],
      [
        "copying",
        "archive",
        "west return"
      ],
      [
        "copying",
        "conservation",
        "east return"
      ]
    ],
    "signature": "Long staggered seven-gallery archive with a highland reading spur, central copying spine and two independent rear conservation wings; deep exterior voids."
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









export function getEn11Buildings(){return SPECS.map(build);}
