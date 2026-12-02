import {repairRoof} from './session09-roof-repairs.mjs';
// S17 original commercial architecture; isolated source candidates.
const SPECS=[
  {
    "category": "butcher",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Saffronhook Split-Court Provisionery",
    "extents": {
      "x": 61,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        4,
        5,
        22,
        24
      ],
      [
        23,
        8,
        36,
        13
      ],
      [
        37,
        4,
        53,
        18
      ],
      [
        39,
        19,
        46,
        28
      ],
      [
        29,
        29,
        55,
        38
      ],
      [
        17,
        30,
        28,
        35
      ]
    ],
    "partitions": [
      [
        "x",
        22,
        8,
        13,
        [
          10,
          11
        ]
      ],
      [
        "x",
        37,
        8,
        13,
        [
          10,
          11
        ]
      ],
      [
        "z",
        18,
        39,
        46,
        [
          42,
          43
        ]
      ],
      [
        "z",
        29,
        39,
        46,
        [
          42,
          43
        ]
      ],
      [
        "x",
        29,
        30,
        35,
        [
          32,
          33
        ]
      ],
      [
        "z",
        17,
        5,
        21,
        [
          12,
          13
        ]
      ]
    ],
    "entry": [
      [
        4,
        10
      ],
      [
        4,
        11
      ]
    ],
    "windows": [
      [
        4,
        7
      ],
      [
        4,
        15
      ],
      [
        4,
        21
      ],
      [
        8,
        5
      ],
      [
        15,
        5
      ],
      [
        21,
        5
      ],
      [
        22,
        19
      ],
      [
        8,
        24
      ],
      [
        17,
        24
      ],
      [
        37,
        6
      ],
      [
        42,
        4
      ],
      [
        49,
        4
      ],
      [
        53,
        7
      ],
      [
        53,
        12
      ],
      [
        53,
        16
      ],
      [
        49,
        18
      ],
      [
        39,
        24
      ],
      [
        46,
        24
      ],
      [
        29,
        37
      ],
      [
        34,
        38
      ],
      [
        43,
        38
      ],
      [
        51,
        38
      ],
      [
        55,
        32
      ],
      [
        55,
        35
      ],
      [
        17,
        32
      ],
      [
        20,
        35
      ],
      [
        26,
        35
      ]
    ],
    "posts": [
      [
        9,
        9
      ],
      [
        17,
        13
      ],
      [
        9,
        21
      ],
      [
        17,
        21
      ],
      [
        29,
        10
      ],
      [
        42,
        8
      ],
      [
        49,
        14
      ],
      [
        43,
        23
      ],
      [
        34,
        33
      ],
      [
        44,
        34
      ],
      [
        51,
        34
      ],
      [
        23,
        32
      ]
    ],
    "ridge": [
      [
        7,
        7,
        19,
        7
      ],
      [
        7,
        22,
        19,
        22
      ],
      [
        39,
        6,
        51,
        6
      ],
      [
        32,
        36,
        52,
        36
      ]
    ],
    "fixtures": [
      [
        8,
        12,
        "service-counter",
        "pack5:086"
      ],
      [
        17,
        8,
        "provision-display",
        "pack5:087"
      ],
      [
        8,
        19,
        "cutting-table",
        "pack4:059"
      ],
      [
        17,
        23,
        "stock-crate",
        "pack4:057"
      ],
      [
        42,
        12,
        "butcher-table",
        "pack4:059"
      ],
      [
        50,
        16,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        31,
        "cold-stock",
        "pack4:057"
      ],
      [
        49,
        35,
        "dispatch-counter",
        "pack5:086"
      ],
      [
        21,
        33,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        14,
        "unlit-lantern"
      ],
      [
        45,
        10,
        "unlit-lantern"
      ],
      [
        46,
        31,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West public provision hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "x1": 21,
          "z0": 6,
          "z1": 16
        },
        "target": [
          13,
          11
        ]
      },
      {
        "name": "South cutting bay",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 5,
          "x1": 21,
          "z0": 18,
          "z1": 23
        },
        "target": [
          12,
          20
        ]
      },
      {
        "name": "East preparation chamber",
        "uses": [
          "butcher-workspace",
          "preparation"
        ],
        "bounds": {
          "x0": 38,
          "x1": 52,
          "z0": 5,
          "z1": 17
        },
        "target": [
          46,
          13
        ]
      },
      {
        "name": "Lower shaded reserve",
        "uses": [
          "cold-storage",
          "storage"
        ],
        "bounds": {
          "x0": 30,
          "x1": 54,
          "z0": 30,
          "z1": 37
        },
        "target": [
          41,
          34
        ]
      },
      {
        "name": "West dispatch spur",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 18,
          "x1": 28,
          "z0": 31,
          "z1": 34
        },
        "target": [
          25,
          33
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired entry"
      ],
      [
        "sales-floor",
        "butcher-workspace",
        "south screen and east neck"
      ],
      [
        "butcher-workspace",
        "cold-storage",
        "covered lower neck"
      ],
      [
        "cold-storage",
        "dispatch",
        "west spur"
      ]
    ],
    "signature": "Offset desert provision halls around a large open court, separate cutting bay and long shaded reserve with a short dispatch spur."
  },
  {
    "category": "bookshop",
    "biome": "snow",
    "size": "large",
    "variation": 1,
    "title": "Frostleaf Crescent Scriptorium",
    "extents": {
      "x": 79,
      "y": 10,
      "z": 58
    },
    "parts": [
      [
        5,
        6,
        27,
        22
      ],
      [
        5,
        23,
        14,
        45
      ],
      [
        15,
        39,
        36,
        51
      ],
      [
        37,
        43,
        49,
        51
      ],
      [
        50,
        30,
        71,
        51
      ],
      [
        59,
        12,
        71,
        29
      ],
      [
        48,
        7,
        58,
        16
      ],
      [
        28,
        10,
        39,
        16
      ],
      [
        40,
        7,
        47,
        19
      ]
    ],
    "partitions": [
      [
        "z",
        22,
        6,
        14,
        [
          9,
          10
        ]
      ],
      [
        "x",
        14,
        39,
        45,
        [
          41,
          42
        ]
      ],
      [
        "x",
        36,
        43,
        51,
        [
          46,
          47
        ]
      ],
      [
        "x",
        50,
        43,
        51,
        [
          46,
          47
        ]
      ],
      [
        "z",
        30,
        59,
        71,
        [
          64,
          65
        ]
      ],
      [
        "x",
        59,
        12,
        16,
        [
          13,
          14
        ]
      ],
      [
        "x",
        47,
        7,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        40,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        27,
        10,
        16,
        [
          12,
          13
        ]
      ]
    ],
    "entry": [
      [
        5,
        13
      ],
      [
        5,
        14
      ]
    ],
    "windows": [
      [
        5,
        8
      ],
      [
        5,
        19
      ],
      [
        10,
        6
      ],
      [
        18,
        6
      ],
      [
        25,
        6
      ],
      [
        21,
        22
      ],
      [
        5,
        27
      ],
      [
        5,
        34
      ],
      [
        5,
        41
      ],
      [
        10,
        45
      ],
      [
        14,
        29
      ],
      [
        14,
        35
      ],
      [
        17,
        39
      ],
      [
        25,
        39
      ],
      [
        33,
        39
      ],
      [
        20,
        51
      ],
      [
        30,
        51
      ],
      [
        42,
        51
      ],
      [
        47,
        51
      ],
      [
        50,
        32
      ],
      [
        54,
        30
      ],
      [
        71,
        34
      ],
      [
        71,
        42
      ],
      [
        71,
        48
      ],
      [
        56,
        51
      ],
      [
        65,
        51
      ],
      [
        59,
        21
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
        65,
        12
      ],
      [
        53,
        7
      ],
      [
        57,
        7
      ],
      [
        40,
        8
      ],
      [
        43,
        19
      ],
      [
        34,
        10
      ],
      [
        34,
        16
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        20,
        17
      ],
      [
        10,
        31
      ],
      [
        10,
        40
      ],
      [
        22,
        44
      ],
      [
        31,
        46
      ],
      [
        42,
        47
      ],
      [
        55,
        35
      ],
      [
        64,
        39
      ],
      [
        66,
        46
      ],
      [
        65,
        20
      ],
      [
        53,
        12
      ],
      [
        43,
        12
      ],
      [
        33,
        13
      ]
    ],
    "ridge": [
      [
        8,
        8,
        24,
        8
      ],
      [
        8,
        25,
        8,
        42
      ],
      [
        18,
        49,
        34,
        49
      ],
      [
        53,
        48,
        68,
        48
      ],
      [
        68,
        15,
        68,
        27
      ],
      [
        50,
        9,
        56,
        9
      ]
    ],
    "fixtures": [
      [
        10,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        21,
        10,
        "book-display",
        "pack5:087"
      ],
      [
        9,
        28,
        "reading-bench",
        "pack4:058"
      ],
      [
        10,
        37,
        "book-display",
        "pack5:087"
      ],
      [
        20,
        46,
        "reading-table",
        "pack4:059"
      ],
      [
        32,
        48,
        "book-display",
        "pack5:087"
      ],
      [
        55,
        39,
        "reading-table",
        "pack4:059"
      ],
      [
        68,
        45,
        "stock-crate",
        "pack4:057"
      ],
      [
        62,
        21,
        "book-display",
        "pack5:087"
      ],
      [
        52,
        14,
        "stock-crate",
        "pack4:057"
      ],
      [
        43,
        16,
        "reading-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        14,
        15,
        "unlit-lantern"
      ],
      [
        11,
        33,
        "unlit-lantern"
      ],
      [
        27,
        46,
        "unlit-lantern"
      ],
      [
        58,
        42,
        "unlit-lantern"
      ],
      [
        67,
        25,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West book exchange",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 6,
          "x1": 26,
          "z0": 7,
          "z1": 21
        },
        "target": [
          17,
          13
        ]
      },
      {
        "name": "Long west reading gallery",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 6,
          "x1": 13,
          "z0": 23,
          "z1": 44
        },
        "target": [
          11,
          32
        ]
      },
      {
        "name": "South archive gallery",
        "uses": [
          "bookshelves",
          "archive"
        ],
        "bounds": {
          "x0": 16,
          "x1": 35,
          "z0": 40,
          "z1": 50
        },
        "target": [
          26,
          45
        ]
      },
      {
        "name": "East winter reading hall",
        "uses": [
          "reading-area",
          "bookshelves"
        ],
        "bounds": {
          "x0": 51,
          "x1": 70,
          "z0": 31,
          "z1": 50
        },
        "target": [
          61,
          42
        ]
      },
      {
        "name": "North east manuscript reserve",
        "uses": [
          "storage",
          "bookshelves"
        ],
        "bounds": {
          "x0": 60,
          "x1": 70,
          "z0": 13,
          "z1": 29
        },
        "target": [
          64,
          24
        ]
      },
      {
        "name": "Northern catalog annex",
        "uses": [
          "catalog",
          "bookshelves"
        ],
        "bounds": {
          "x0": 49,
          "x1": 58,
          "z0": 8,
          "z1": 15
        },
        "target": [
          54,
          11
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired gate"
      ],
      [
        "sales-floor",
        "reading-area",
        "west wing"
      ],
      [
        "reading-area",
        "archive",
        "south gallery"
      ],
      [
        "archive",
        "bookshelves",
        "east passage"
      ],
      [
        "bookshelves",
        "storage",
        "northern wing"
      ],
      [
        "storage",
        "catalog",
        "north annex"
      ]
    ],
    "signature": "Crescent chain of snowbound reading galleries around a deep open garden, joined by unequal northern and southern passages."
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





export function getBuilderASession17(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
