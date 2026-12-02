// EN10 original regional butcher and bookshop full-deck plans.
const SPECS=[
  {
    "category": "butcher",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Amberknife Bent-Court Provision House",
    "extents": {
      "x": 35,
      "y": 10,
      "z": 37
    },
    "parts": [
      [
        3,
        3,
        19,
        12
      ],
      [
        14,
        10,
        29,
        23
      ],
      [
        7,
        21,
        20,
        32
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        10,
        12,
        [
          10,
          11
        ]
      ],
      [
        "z",
        23,
        14,
        20,
        [
          16,
          17
        ]
      ]
    ],
    "entry": [
      [
        10,
        3
      ],
      [
        11,
        3
      ]
    ],
    "windows": [
      [
        6,
        3
      ],
      [
        17,
        3
      ],
      [
        3,
        7
      ],
      [
        19,
        6
      ],
      [
        29,
        14
      ],
      [
        29,
        20
      ],
      [
        24,
        23
      ],
      [
        7,
        25
      ],
      [
        7,
        29
      ],
      [
        20,
        27
      ],
      [
        11,
        32
      ],
      [
        17,
        32
      ]
    ],
    "posts": [
      [
        6,
        6
      ],
      [
        16,
        8
      ],
      [
        23,
        14
      ],
      [
        26,
        20
      ],
      [
        10,
        25
      ],
      [
        17,
        29
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        14,
        6,
        "meat-display",
        "pack5:087"
      ],
      [
        22,
        17,
        "cutting-table",
        "pack4:059"
      ],
      [
        10,
        28,
        "inspection-table",
        "pack4:059"
      ],
      [
        17,
        30,
        "secure-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        8,
        "unlit-lantern"
      ],
      [
        13,
        26,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Shaded provision salon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 18,
          "z0": 4,
          "z1": 9
        },
        "target": [
          11,
          7
        ]
      },
      {
        "name": "Offset preparation chamber",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 20,
          "x1": 28,
          "z0": 11,
          "z1": 22
        },
        "target": [
          24,
          16
        ]
      },
      {
        "name": "Rear inspection and stock hall",
        "uses": [
          "inspection",
          "cold-storage"
        ],
        "bounds": {
          "x0": 8,
          "x1": 19,
          "z0": 24,
          "z1": 31
        },
        "target": [
          13,
          28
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
        "east double opening"
      ],
      [
        "butcher-workspace",
        "inspection",
        "rear double opening"
      ]
    ],
    "signature": "Offset bent provision hall with two deep outside recesses, independently enclosed preparation and stock wings."
  },
  {
    "category": "bookshop",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Highquill Crosswind Reading Exchange",
    "extents": {
      "x": 51,
      "y": 10,
      "z": 52
    },
    "parts": [
      [
        16,
        3,
        32,
        13
      ],
      [
        4,
        10,
        19,
        29
      ],
      [
        29,
        10,
        45,
        24
      ],
      [
        15,
        25,
        34,
        39
      ],
      [
        22,
        39,
        44,
        47
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        10,
        13,
        [
          11,
          12
        ]
      ],
      [
        "x",
        29,
        10,
        13,
        [
          11,
          12
        ]
      ],
      [
        "x",
        19,
        25,
        29,
        [
          27,
          28
        ]
      ],
      [
        "z",
        39,
        22,
        34,
        [
          27,
          28
        ]
      ]
    ],
    "entry": [
      [
        23,
        3
      ],
      [
        24,
        3
      ]
    ],
    "windows": [
      [
        19,
        3
      ],
      [
        29,
        3
      ],
      [
        16,
        6
      ],
      [
        32,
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
        10,
        29
      ],
      [
        45,
        14
      ],
      [
        45,
        21
      ],
      [
        37,
        24
      ],
      [
        15,
        34
      ],
      [
        34,
        32
      ],
      [
        22,
        43
      ],
      [
        44,
        42
      ],
      [
        29,
        47
      ],
      [
        40,
        47
      ]
    ],
    "posts": [
      [
        19,
        6
      ],
      [
        29,
        8
      ],
      [
        8,
        15
      ],
      [
        14,
        24
      ],
      [
        34,
        14
      ],
      [
        41,
        21
      ],
      [
        19,
        31
      ],
      [
        29,
        35
      ],
      [
        26,
        43
      ],
      [
        40,
        44
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        20,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        27,
        6,
        "book-display",
        "pack5:087"
      ],
      [
        9,
        19,
        "bookshelf",
        "pack5:087"
      ],
      [
        36,
        18,
        "reading-bench",
        "pack4:058"
      ],
      [
        23,
        30,
        "reading-table",
        "pack4:059"
      ],
      [
        27,
        44,
        "archive-shelf",
        "pack5:087"
      ],
      [
        36,
        43,
        "copying-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        25,
        9,
        "unlit-lantern"
      ],
      [
        31,
        34,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Passside folio salon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 20,
          "x1": 28,
          "z0": 4,
          "z1": 12
        },
        "target": [
          24,
          7
        ]
      },
      {
        "name": "West book gallery",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 5,
          "x1": 18,
          "z0": 11,
          "z1": 24
        },
        "target": [
          12,
          18
        ]
      },
      {
        "name": "East reading pavilion",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 30,
          "x1": 44,
          "z0": 11,
          "z1": 23
        },
        "target": [
          37,
          17
        ]
      },
      {
        "name": "Central reading chamber",
        "uses": [
          "reading-gallery"
        ],
        "bounds": {
          "x0": 20,
          "x1": 33,
          "z0": 26,
          "z1": 38
        },
        "target": [
          25,
          33
        ]
      },
      {
        "name": "Rear archive and copying hall",
        "uses": [
          "archive",
          "copying"
        ],
        "bounds": {
          "x0": 23,
          "x1": 43,
          "z0": 40,
          "z1": 46
        },
        "target": [
          33,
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
        "bookshelves",
        "west double portal"
      ],
      [
        "sales-floor",
        "reading-area",
        "east double portal"
      ],
      [
        "bookshelves",
        "reading-gallery",
        "west return portal"
      ],
      [
        "reading-gallery",
        "archive",
        "rear double portal"
      ]
    ],
    "signature": "Tall narrow arrival spine, uneven east and west galleries, offset central reading chamber and transverse rear archive, preserving open exterior notches."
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








export function getEn10Buildings(){return SPECS.map(build);}
