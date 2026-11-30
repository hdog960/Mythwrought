import {repairRoof} from './session09-roof-repairs.mjs';
// S14 original commercial architecture.
const SPECS=[
  {
    "category": "tailor",
    "biome": "enchanted-forest",
    "size": "large",
    "variation": 4,
    "title": "Moonthread Open-Grove Loom Court",
    "extents": {
      "x": 84,
      "y": 10,
      "z": 72
    },
    "parts": [
      [
        5,
        7,
        22,
        58
      ],
      [
        23,
        7,
        58,
        19
      ],
      [
        59,
        7,
        76,
        42
      ],
      [
        59,
        43,
        70,
        61
      ],
      [
        38,
        49,
        58,
        61
      ],
      [
        33,
        54,
        37,
        58
      ],
      [
        26,
        53,
        32,
        64
      ]
    ],
    "partitions": [
      [
        "z",
        25,
        6,
        21,
        [
          13,
          14
        ]
      ],
      [
        "z",
        43,
        6,
        21,
        [
          13,
          14
        ]
      ],
      [
        "x",
        22,
        8,
        18,
        [
          12,
          13
        ]
      ],
      [
        "x",
        40,
        8,
        18,
        [
          12,
          13
        ]
      ],
      [
        "x",
        59,
        8,
        18,
        [
          12,
          13
        ]
      ],
      [
        "z",
        27,
        60,
        75,
        [
          66,
          67
        ]
      ],
      [
        "z",
        43,
        60,
        69,
        [
          64,
          65
        ]
      ],
      [
        "x",
        59,
        50,
        60,
        [
          54,
          55
        ]
      ],
      [
        "x",
        38,
        54,
        58,
        [
          55,
          56
        ]
      ],
      [
        "x",
        32,
        54,
        58,
        [
          55,
          56
        ]
      ]
    ],
    "entry": [
      [
        5,
        15
      ],
      [
        5,
        16
      ]
    ],
    "windows": [
      [
        5,
        10
      ],
      [
        5,
        21
      ],
      [
        5,
        32
      ],
      [
        5,
        39
      ],
      [
        5,
        49
      ],
      [
        5,
        54
      ],
      [
        10,
        7
      ],
      [
        17,
        7
      ],
      [
        10,
        58
      ],
      [
        18,
        58
      ],
      [
        22,
        30
      ],
      [
        22,
        37
      ],
      [
        22,
        48
      ],
      [
        29,
        7
      ],
      [
        35,
        7
      ],
      [
        47,
        7
      ],
      [
        54,
        7
      ],
      [
        29,
        19
      ],
      [
        48,
        19
      ],
      [
        64,
        7
      ],
      [
        71,
        7
      ],
      [
        76,
        12
      ],
      [
        76,
        22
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
        59,
        24
      ],
      [
        59,
        34
      ],
      [
        70,
        46
      ],
      [
        70,
        55
      ],
      [
        64,
        61
      ],
      [
        48,
        61
      ],
      [
        43,
        49
      ],
      [
        52,
        49
      ],
      [
        26,
        56
      ],
      [
        26,
        61
      ],
      [
        29,
        64
      ]
    ],
    "posts": [
      [
        10,
        12
      ],
      [
        18,
        20
      ],
      [
        10,
        31
      ],
      [
        18,
        38
      ],
      [
        10,
        49
      ],
      [
        17,
        54
      ],
      [
        28,
        13
      ],
      [
        35,
        15
      ],
      [
        46,
        13
      ],
      [
        53,
        15
      ],
      [
        64,
        12
      ],
      [
        71,
        20
      ],
      [
        63,
        33
      ],
      [
        71,
        37
      ],
      [
        64,
        48
      ],
      [
        66,
        56
      ],
      [
        43,
        55
      ],
      [
        53,
        57
      ],
      [
        29,
        61
      ]
    ],
    "ridge": [
      [
        9,
        10,
        9,
        22
      ],
      [
        17,
        29,
        17,
        39
      ],
      [
        9,
        47,
        9,
        54
      ],
      [
        26,
        11,
        36,
        11
      ],
      [
        44,
        11,
        55,
        11
      ],
      [
        63,
        12,
        63,
        24
      ],
      [
        71,
        31,
        71,
        39
      ],
      [
        63,
        46,
        63,
        57
      ],
      [
        41,
        52,
        55,
        52
      ],
      [
        28,
        56,
        28,
        61
      ]
    ],
    "fixtures": [
      [
        10,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        11,
        "garment-display",
        "pack5:087"
      ],
      [
        11,
        29,
        "fitting-bench",
        "pack4:058"
      ],
      [
        17,
        35,
        "fabric-display",
        "pack5:087"
      ],
      [
        11,
        46,
        "cutting-table",
        "pack4:059"
      ],
      [
        18,
        53,
        "fabric-stock",
        "pack4:057"
      ],
      [
        28,
        15,
        "loom-table",
        "pack4:059"
      ],
      [
        36,
        12,
        "fabric-display",
        "pack5:087"
      ],
      [
        46,
        15,
        "dye-table",
        "pack4:059"
      ],
      [
        53,
        11,
        "stock-crate",
        "pack4:057"
      ],
      [
        64,
        16,
        "finishing-table",
        "pack4:059"
      ],
      [
        72,
        24,
        "garment-display",
        "pack5:087"
      ],
      [
        65,
        35,
        "sewing-table",
        "pack4:059"
      ],
      [
        65,
        46,
        "stock-crate",
        "pack4:057"
      ],
      [
        48,
        57,
        "dispatch-table",
        "pack4:059"
      ],
      [
        29,
        57,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        19,
        "unlit-lantern"
      ],
      [
        15,
        40,
        "unlit-lantern"
      ],
      [
        32,
        16,
        "unlit-lantern"
      ],
      [
        68,
        24,
        "unlit-lantern"
      ],
      [
        61,
        54,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West arrival salon",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 6,
          "x1": 21,
          "z0": 8,
          "z1": 24
        },
        "target": [
          14,
          16
        ]
      },
      {
        "name": "Private fitting wing",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 6,
          "x1": 21,
          "z0": 26,
          "z1": 42
        },
        "target": [
          14,
          34
        ]
      },
      {
        "name": "South cutting atelier",
        "uses": [
          "cutting"
        ],
        "bounds": {
          "x0": 6,
          "x1": 21,
          "z0": 44,
          "z1": 57
        },
        "target": [
          14,
          50
        ]
      },
      {
        "name": "North loom gallery",
        "uses": [
          "weaving"
        ],
        "bounds": {
          "x0": 23,
          "x1": 39,
          "z0": 8,
          "z1": 18
        },
        "target": [
          32,
          12
        ]
      },
      {
        "name": "North dye preparation",
        "uses": [
          "dye-preparation"
        ],
        "bounds": {
          "x0": 41,
          "x1": 58,
          "z0": 8,
          "z1": 18
        },
        "target": [
          50,
          14
        ]
      },
      {
        "name": "East finishing gallery",
        "uses": [
          "finishing"
        ],
        "bounds": {
          "x0": 60,
          "x1": 75,
          "z0": 8,
          "z1": 26
        },
        "target": [
          68,
          17
        ]
      },
      {
        "name": "East textile stores",
        "uses": [
          "fabric-stock"
        ],
        "bounds": {
          "x0": 60,
          "x1": 75,
          "z0": 28,
          "z1": 42
        },
        "target": [
          68,
          35
        ]
      },
      {
        "name": "Southern shipping court",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 39,
          "x1": 58,
          "z0": 50,
          "z1": 60
        },
        "target": [
          49,
          54
        ]
      },
      {
        "name": "Quiet reserve lodge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 27,
          "x1": 31,
          "z0": 54,
          "z1": 63
        },
        "target": [
          30,
          60
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west entry"
      ],
      [
        "sales-floor",
        "fitting-area",
        "south screen"
      ],
      [
        "fitting-area",
        "cutting",
        "south screen"
      ],
      [
        "sales-floor",
        "weaving",
        "north arch"
      ],
      [
        "weaving",
        "dye-preparation",
        "east screen"
      ],
      [
        "dye-preparation",
        "finishing",
        "east gallery"
      ],
      [
        "finishing",
        "fabric-stock",
        "south screen"
      ],
      [
        "fabric-stock",
        "dispatch",
        "return wing"
      ],
      [
        "dispatch",
        "storage",
        "narrow covered link"
      ]
    ],
    "signature": "Open-grove horseshoe loom court with a long western fitting wing, continuous northern gallery and staggered southern return, framing a vast unbuilt grove."
  },
  {
    "category": "bookshop",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Sandfolio Twin-Spire Reading House",
    "extents": {
      "x": 64,
      "y": 10,
      "z": 62
    },
    "parts": [
      [
        5,
        4,
        20,
        25
      ],
      [
        21,
        12,
        29,
        16
      ],
      [
        30,
        5,
        44,
        29
      ],
      [
        36,
        30,
        41,
        38
      ],
      [
        29,
        39,
        49,
        50
      ],
      [
        18,
        44,
        28,
        48
      ],
      [
        7,
        37,
        17,
        55
      ]
    ],
    "partitions": [
      [
        "x",
        20,
        12,
        16,
        [
          13,
          14
        ]
      ],
      [
        "x",
        30,
        12,
        16,
        [
          13,
          14
        ]
      ],
      [
        "z",
        19,
        31,
        43,
        [
          37,
          38
        ]
      ],
      [
        "z",
        29,
        36,
        41,
        [
          38,
          39
        ]
      ],
      [
        "z",
        39,
        36,
        41,
        [
          38,
          39
        ]
      ],
      [
        "x",
        29,
        44,
        48,
        [
          45,
          46
        ]
      ],
      [
        "x",
        17,
        44,
        48,
        [
          45,
          46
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
        20
      ],
      [
        9,
        4
      ],
      [
        16,
        4
      ],
      [
        10,
        25
      ],
      [
        18,
        25
      ],
      [
        30,
        8
      ],
      [
        34,
        5
      ],
      [
        41,
        5
      ],
      [
        44,
        9
      ],
      [
        44,
        24
      ],
      [
        31,
        29
      ],
      [
        43,
        29
      ],
      [
        29,
        42
      ],
      [
        32,
        50
      ],
      [
        46,
        50
      ],
      [
        49,
        42
      ],
      [
        49,
        47
      ],
      [
        7,
        40
      ],
      [
        7,
        51
      ],
      [
        11,
        37
      ],
      [
        12,
        55
      ],
      [
        16,
        55
      ]
    ],
    "posts": [
      [
        10,
        8
      ],
      [
        16,
        20
      ],
      [
        34,
        10
      ],
      [
        41,
        15
      ],
      [
        34,
        24
      ],
      [
        41,
        26
      ],
      [
        33,
        43
      ],
      [
        45,
        46
      ],
      [
        10,
        41
      ],
      [
        14,
        52
      ]
    ],
    "ridge": [
      [
        9,
        10,
        16,
        10
      ],
      [
        9,
        21,
        16,
        21
      ],
      [
        34,
        12,
        41,
        12
      ],
      [
        34,
        24,
        40,
        24
      ],
      [
        33,
        46,
        45,
        46
      ],
      [
        11,
        40,
        11,
        52
      ]
    ],
    "fixtures": [
      [
        10,
        13,
        "service-counter",
        "pack5:086"
      ],
      [
        16,
        9,
        "book-display",
        "pack5:087"
      ],
      [
        10,
        21,
        "bookshelf",
        "pack5:087"
      ],
      [
        35,
        14,
        "reading-table",
        "pack4:059"
      ],
      [
        41,
        12,
        "bookshelf",
        "pack5:087"
      ],
      [
        35,
        26,
        "copying-table",
        "pack4:059"
      ],
      [
        45,
        43,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        47,
        "archive-table",
        "pack4:059"
      ],
      [
        11,
        44,
        "reading-bench",
        "pack4:058"
      ],
      [
        14,
        49,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        17,
        "unlit-lantern"
      ],
      [
        38,
        23,
        "unlit-lantern"
      ],
      [
        40,
        44,
        "unlit-lantern"
      ],
      [
        10,
        50,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West book market",
        "uses": [
          "sales-floor",
          "service-counter",
          "bookshelves"
        ],
        "bounds": {
          "x0": 6,
          "x1": 19,
          "z0": 5,
          "z1": 24
        },
        "target": [
          13,
          14
        ]
      },
      {
        "name": "North reading gallery",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 31,
          "x1": 43,
          "z0": 6,
          "z1": 18
        },
        "target": [
          38,
          11
        ]
      },
      {
        "name": "Copying workshop",
        "uses": [
          "copying"
        ],
        "bounds": {
          "x0": 31,
          "x1": 43,
          "z0": 20,
          "z1": 28
        },
        "target": [
          38,
          24
        ]
      },
      {
        "name": "South manuscript reserve",
        "uses": [
          "archive",
          "storage"
        ],
        "bounds": {
          "x0": 30,
          "x1": 48,
          "z0": 40,
          "z1": 49
        },
        "target": [
          40,
          45
        ]
      },
      {
        "name": "West quiet reading annex",
        "uses": [
          "study",
          "rest"
        ],
        "bounds": {
          "x0": 8,
          "x1": 16,
          "z0": 38,
          "z1": 54
        },
        "target": [
          12,
          47
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west entry"
      ],
      [
        "sales-floor",
        "reading-area",
        "offset neck"
      ],
      [
        "reading-area",
        "copying",
        "screen"
      ],
      [
        "copying",
        "archive",
        "south passage"
      ],
      [
        "archive",
        "study",
        "west neck"
      ]
    ],
    "signature": "Two unequal upright manuscript wings with a descending narrow neck into a long low archive and a detached-looking western reading annex linked by a covered bridge."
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





export function getBuilderASession14(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
