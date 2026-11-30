import {repairRoof} from './session09-roof-repairs.mjs';
// S21 original commercial architecture. Isolated candidate only.
const SPECS=[
  {
    "category": "market-square",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 4,
    "title": "Gloamwillow Forked Canopy Exchange",
    "extents": {
      "x": 88,
      "y": 10,
      "z": 70
    },
    "parts": [
      [
        32,
        24,
        53,
        42
      ],
      [
        6,
        7,
        25,
        25
      ],
      [
        26,
        19,
        35,
        25
      ],
      [
        48,
        17,
        65,
        23
      ],
      [
        66,
        5,
        80,
        29
      ],
      [
        14,
        43,
        31,
        61
      ],
      [
        26,
        35,
        35,
        42
      ],
      [
        54,
        37,
        64,
        43
      ],
      [
        65,
        34,
        80,
        56
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        19,
        25,
        [
          21,
          22
        ]
      ],
      [
        "x",
        32,
        24,
        25,
        [
          24,
          25
        ]
      ],
      [
        "z",
        24,
        48,
        53,
        [
          50,
          51
        ]
      ],
      [
        "x",
        53,
        37,
        42,
        [
          39,
          40
        ]
      ],
      [
        "x",
        65,
        37,
        43,
        [
          39,
          40
        ]
      ],
      [
        "z",
        42,
        26,
        31,
        [
          28,
          29
        ]
      ],
      [
        "z",
        43,
        26,
        31,
        [
          28,
          29
        ]
      ]
    ],
    "entry": [
      [
        39,
        24
      ],
      [
        40,
        24
      ]
    ],
    "posts": [
      [
        36,
        28
      ],
      [
        48,
        28
      ],
      [
        36,
        38
      ],
      [
        48,
        38
      ],
      [
        10,
        11
      ],
      [
        21,
        11
      ],
      [
        10,
        21
      ],
      [
        21,
        21
      ],
      [
        70,
        9
      ],
      [
        76,
        9
      ],
      [
        70,
        19
      ],
      [
        76,
        25
      ],
      [
        18,
        47
      ],
      [
        27,
        47
      ],
      [
        18,
        57
      ],
      [
        27,
        57
      ],
      [
        69,
        38
      ],
      [
        76,
        38
      ],
      [
        69,
        52
      ],
      [
        76,
        52
      ]
    ],
    "ridge": [
      [
        34,
        26,
        51,
        26
      ],
      [
        34,
        40,
        51,
        40
      ],
      [
        8,
        9,
        23,
        9
      ],
      [
        8,
        23,
        23,
        23
      ],
      [
        68,
        7,
        78,
        7
      ],
      [
        68,
        27,
        78,
        27
      ],
      [
        16,
        45,
        29,
        45
      ],
      [
        16,
        59,
        29,
        59
      ],
      [
        67,
        36,
        78,
        36
      ],
      [
        67,
        54,
        78,
        54
      ]
    ],
    "fixtures": [
      [
        39,
        29,
        "service-counter",
        "pack5:086"
      ],
      [
        46,
        36,
        "vendor-display",
        "pack5:087"
      ],
      [
        13,
        15,
        "vendor-display",
        "pack5:087"
      ],
      [
        19,
        20,
        "public-bench",
        "pack4:058"
      ],
      [
        73,
        15,
        "vendor-display",
        "pack5:087"
      ],
      [
        73,
        23,
        "vendor-display",
        "pack5:087"
      ],
      [
        21,
        51,
        "vendor-display",
        "pack5:087"
      ],
      [
        25,
        55,
        "public-bench",
        "pack4:058"
      ],
      [
        73,
        44,
        "vendor-display",
        "pack5:087"
      ],
      [
        72,
        49,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        43,
        31,
        "unlit-lantern"
      ],
      [
        16,
        17,
        "unlit-lantern"
      ],
      [
        73,
        12,
        "unlit-lantern"
      ],
      [
        22,
        49,
        "unlit-lantern"
      ],
      [
        73,
        46,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Central sheltered exchange",
        "uses": [
          "square",
          "public-circulation"
        ],
        "bounds": {
          "x0": 33,
          "x1": 52,
          "z0": 25,
          "z1": 41
        },
        "target": [
          43,
          34
        ]
      },
      {
        "name": "Northwest forest stalls",
        "uses": [
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 7,
          "x1": 24,
          "z0": 8,
          "z1": 24
        },
        "target": [
          16,
          18
        ]
      },
      {
        "name": "Northeast dye and herb stalls",
        "uses": [
          "herb-stalls",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 67,
          "x1": 79,
          "z0": 6,
          "z1": 28
        },
        "target": [
          72,
          17
        ]
      },
      {
        "name": "Southwest wicker hall",
        "uses": [
          "wicker-stalls"
        ],
        "bounds": {
          "x0": 15,
          "x1": 30,
          "z0": 44,
          "z1": 60
        },
        "target": [
          23,
          53
        ]
      },
      {
        "name": "Southeast carved goods gallery",
        "uses": [
          "artisan-stalls"
        ],
        "bounds": {
          "x0": 66,
          "x1": 79,
          "z0": 35,
          "z1": 55
        },
        "target": [
          74,
          45
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "square",
        "north entrance"
      ],
      [
        "square",
        "vendor-stalls",
        "northwest neck"
      ],
      [
        "square",
        "herb-stalls",
        "northeast neck"
      ],
      [
        "square",
        "wicker-stalls",
        "southwest neck"
      ],
      [
        "square",
        "artisan-stalls",
        "southeast neck"
      ]
    ],
    "signature": "Four irregular forest trading pavilions around a compact covered hub and deep exterior gardens.",
    "windows": [
      [
        32,
        33
      ],
      [
        33,
        42
      ],
      [
        39,
        42
      ],
      [
        45,
        24
      ],
      [
        45,
        42
      ],
      [
        51,
        42
      ],
      [
        53,
        27
      ],
      [
        53,
        33
      ],
      [
        6,
        9
      ],
      [
        6,
        15
      ],
      [
        6,
        21
      ],
      [
        9,
        7
      ],
      [
        9,
        25
      ],
      [
        15,
        7
      ],
      [
        15,
        25
      ],
      [
        21,
        7
      ],
      [
        21,
        25
      ],
      [
        25,
        9
      ],
      [
        25,
        15
      ],
      [
        27,
        19
      ],
      [
        27,
        25
      ],
      [
        33,
        19
      ],
      [
        35,
        21
      ],
      [
        48,
        21
      ],
      [
        51,
        17
      ],
      [
        57,
        17
      ],
      [
        57,
        23
      ],
      [
        63,
        17
      ],
      [
        63,
        23
      ],
      [
        66,
        9
      ],
      [
        66,
        15
      ],
      [
        66,
        27
      ],
      [
        69,
        5
      ],
      [
        69,
        29
      ],
      [
        75,
        5
      ],
      [
        75,
        29
      ],
      [
        80,
        9
      ],
      [
        80,
        15
      ],
      [
        80,
        21
      ],
      [
        80,
        27
      ],
      [
        14,
        45
      ],
      [
        14,
        51
      ],
      [
        14,
        57
      ],
      [
        15,
        43
      ],
      [
        15,
        61
      ],
      [
        21,
        43
      ],
      [
        21,
        61
      ],
      [
        27,
        61
      ],
      [
        31,
        45
      ],
      [
        31,
        51
      ],
      [
        31,
        57
      ],
      [
        26,
        39
      ],
      [
        27,
        35
      ],
      [
        57,
        37
      ],
      [
        57,
        43
      ],
      [
        63,
        37
      ],
      [
        63,
        43
      ],
      [
        65,
        45
      ],
      [
        65,
        51
      ],
      [
        69,
        34
      ],
      [
        69,
        56
      ],
      [
        75,
        34
      ],
      [
        75,
        56
      ],
      [
        80,
        39
      ],
      [
        80,
        45
      ],
      [
        80,
        51
      ]
    ]
  },
  {
    "category": "bookshop",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Copperleaf Longfold Reading Exchange",
    "extents": {
      "x": 94,
      "y": 10,
      "z": 60
    },
    "parts": [
      [
        5,
        8,
        24,
        31
      ],
      [
        25,
        18,
        36,
        24
      ],
      [
        37,
        5,
        60,
        32
      ],
      [
        46,
        33,
        53,
        39
      ],
      [
        35,
        40,
        66,
        53
      ],
      [
        67,
        44,
        75,
        50
      ],
      [
        76,
        24,
        89,
        53
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        18,
        24,
        [
          20,
          21
        ]
      ],
      [
        "x",
        37,
        18,
        24,
        [
          20,
          21
        ]
      ],
      [
        "z",
        32,
        46,
        53,
        [
          49,
          50
        ]
      ],
      [
        "z",
        40,
        46,
        53,
        [
          49,
          50
        ]
      ],
      [
        "x",
        66,
        44,
        50,
        [
          46,
          47
        ]
      ],
      [
        "x",
        76,
        44,
        50,
        [
          46,
          47
        ]
      ],
      [
        "z",
        24,
        6,
        23,
        [
          14,
          15
        ]
      ],
      [
        "x",
        49,
        6,
        31,
        [
          17,
          18,
          27,
          28
        ]
      ]
    ],
    "entry": [
      [
        5,
        17
      ],
      [
        5,
        18
      ]
    ],
    "posts": [
      [
        9,
        12
      ],
      [
        20,
        12
      ],
      [
        9,
        28
      ],
      [
        20,
        28
      ],
      [
        41,
        9
      ],
      [
        56,
        9
      ],
      [
        41,
        23
      ],
      [
        56,
        23
      ],
      [
        41,
        29
      ],
      [
        56,
        29
      ],
      [
        39,
        43
      ],
      [
        60,
        43
      ],
      [
        39,
        50
      ],
      [
        60,
        50
      ],
      [
        80,
        28
      ],
      [
        85,
        28
      ],
      [
        80,
        40
      ],
      [
        85,
        49
      ]
    ],
    "ridge": [
      [
        7,
        10,
        22,
        10
      ],
      [
        7,
        29,
        22,
        29
      ],
      [
        39,
        7,
        58,
        7
      ],
      [
        39,
        30,
        58,
        30
      ],
      [
        37,
        42,
        64,
        42
      ],
      [
        37,
        51,
        64,
        51
      ],
      [
        78,
        26,
        87,
        26
      ],
      [
        78,
        51,
        87,
        51
      ]
    ],
    "fixtures": [
      [
        11,
        15,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        19,
        "book-display",
        "pack5:087"
      ],
      [
        12,
        27,
        "reading-bench",
        "pack4:058"
      ],
      [
        43,
        14,
        "book-display",
        "pack5:087"
      ],
      [
        54,
        15,
        "reading-table",
        "pack4:059"
      ],
      [
        55,
        27,
        "book-display",
        "pack5:087"
      ],
      [
        43,
        47,
        "reading-table",
        "pack4:059"
      ],
      [
        56,
        47,
        "book-display",
        "pack5:087"
      ],
      [
        82,
        33,
        "book-display",
        "pack5:087"
      ],
      [
        84,
        46,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        13,
        "unlit-lantern"
      ],
      [
        16,
        28,
        "unlit-lantern"
      ],
      [
        44,
        20,
        "unlit-lantern"
      ],
      [
        54,
        24,
        "unlit-lantern"
      ],
      [
        50,
        47,
        "unlit-lantern"
      ],
      [
        82,
        42,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West public book counter",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 6,
          "x1": 23,
          "z0": 9,
          "z1": 23
        },
        "target": [
          15,
          18
        ]
      },
      {
        "name": "West quiet reading chamber",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 6,
          "x1": 23,
          "z0": 25,
          "z1": 30
        },
        "target": [
          15,
          27
        ]
      },
      {
        "name": "Central catalog hall",
        "uses": [
          "catalog"
        ],
        "bounds": {
          "x0": 38,
          "x1": 48,
          "z0": 6,
          "z1": 31
        },
        "target": [
          44,
          18
        ]
      },
      {
        "name": "Central east manuscript wing",
        "uses": [
          "manuscripts",
          "bookshelves"
        ],
        "bounds": {
          "x0": 50,
          "x1": 59,
          "z0": 6,
          "z1": 31
        },
        "target": [
          54,
          18
        ]
      },
      {
        "name": "South long reading hall",
        "uses": [
          "reading-hall"
        ],
        "bounds": {
          "x0": 36,
          "x1": 65,
          "z0": 41,
          "z1": 52
        },
        "target": [
          50,
          46
        ]
      },
      {
        "name": "Far private archive",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 77,
          "x1": 88,
          "z0": 25,
          "z1": 52
        },
        "target": [
          83,
          38
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired entrance"
      ],
      [
        "sales-floor",
        "reading-area",
        "south screen"
      ],
      [
        "sales-floor",
        "catalog",
        "east passage"
      ],
      [
        "catalog",
        "manuscripts",
        "partition doors"
      ],
      [
        "manuscripts",
        "reading-hall",
        "southern neck"
      ],
      [
        "reading-hall",
        "archive",
        "east narrow passage"
      ]
    ],
    "signature": "A long, folded sequence of unequal reading chambers, two internal reading screens and an isolated-looking archive wing.",
    "windows": [
      [
        5,
        9
      ],
      [
        5,
        21
      ],
      [
        5,
        27
      ],
      [
        9,
        8
      ],
      [
        9,
        31
      ],
      [
        15,
        8
      ],
      [
        15,
        31
      ],
      [
        21,
        8
      ],
      [
        21,
        31
      ],
      [
        24,
        9
      ],
      [
        24,
        15
      ],
      [
        24,
        27
      ],
      [
        27,
        18
      ],
      [
        27,
        24
      ],
      [
        33,
        18
      ],
      [
        33,
        24
      ],
      [
        37,
        9
      ],
      [
        37,
        15
      ],
      [
        37,
        27
      ],
      [
        39,
        5
      ],
      [
        39,
        32
      ],
      [
        45,
        5
      ],
      [
        45,
        32
      ],
      [
        51,
        5
      ],
      [
        57,
        5
      ],
      [
        57,
        32
      ],
      [
        60,
        9
      ],
      [
        60,
        15
      ],
      [
        60,
        21
      ],
      [
        60,
        27
      ],
      [
        46,
        33
      ],
      [
        46,
        39
      ],
      [
        53,
        33
      ],
      [
        53,
        39
      ],
      [
        35,
        45
      ],
      [
        35,
        51
      ],
      [
        39,
        40
      ],
      [
        39,
        53
      ],
      [
        45,
        40
      ],
      [
        45,
        53
      ],
      [
        51,
        53
      ],
      [
        57,
        40
      ],
      [
        57,
        53
      ],
      [
        63,
        40
      ],
      [
        63,
        53
      ],
      [
        66,
        51
      ],
      [
        69,
        44
      ],
      [
        69,
        50
      ],
      [
        75,
        44
      ],
      [
        75,
        50
      ],
      [
        76,
        27
      ],
      [
        76,
        33
      ],
      [
        76,
        39
      ],
      [
        76,
        51
      ],
      [
        81,
        24
      ],
      [
        81,
        53
      ],
      [
        87,
        24
      ],
      [
        87,
        53
      ],
      [
        89,
        27
      ],
      [
        89,
        33
      ],
      [
        89,
        39
      ],
      [
        89,
        45
      ],
      [
        89,
        51
      ]
    ]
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





export function getBuilderASession21(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
