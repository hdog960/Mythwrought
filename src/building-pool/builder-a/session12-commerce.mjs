import {repairRoof} from './session09-roof-repairs.mjs';
// S12 original commercial architecture with full decks and regional coverings.
const SPECS=[
  {
    "category": "market-square",
    "biome": "desert",
    "size": "small",
    "variation": 4,
    "title": "Suncopper Bent-Spur Bazaar",
    "extents": {
      "x": 36,
      "y": 10,
      "z": 34
    },
    "parts": [
      [
        3,
        3,
        13,
        13
      ],
      [
        14,
        8,
        18,
        11
      ],
      [
        19,
        5,
        29,
        17
      ],
      [
        23,
        18,
        27,
        22
      ],
      [
        20,
        23,
        31,
        29
      ]
    ],
    "partitions": [
      [
        "x",
        13,
        8,
        11,
        [
          9,
          10
        ]
      ],
      [
        "x",
        19,
        8,
        11,
        [
          9,
          10
        ]
      ],
      [
        "z",
        17,
        23,
        27,
        [
          24,
          25
        ]
      ],
      [
        "z",
        23,
        23,
        27,
        [
          24,
          25
        ]
      ]
    ],
    "entry": [
      [
        3,
        8
      ],
      [
        3,
        9
      ]
    ],
    "windows": [
      [
        3,
        5
      ],
      [
        3,
        11
      ],
      [
        7,
        3
      ],
      [
        10,
        3
      ],
      [
        8,
        13
      ],
      [
        19,
        6
      ],
      [
        23,
        5
      ],
      [
        29,
        8
      ],
      [
        29,
        14
      ],
      [
        20,
        17
      ],
      [
        31,
        25
      ],
      [
        31,
        26
      ],
      [
        23,
        29
      ],
      [
        27,
        29
      ]
    ],
    "posts": [
      [
        7,
        6
      ],
      [
        10,
        11
      ],
      [
        22,
        8
      ],
      [
        26,
        13
      ],
      [
        22,
        26
      ],
      [
        28,
        27
      ]
    ],
    "ridge": [
      [
        6,
        6,
        10,
        6
      ],
      [
        22,
        12,
        26,
        12
      ],
      [
        23,
        26,
        28,
        26
      ]
    ],
    "fixtures": [
      [
        6,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        10,
        5,
        "vendor-display",
        "pack5:087"
      ],
      [
        22,
        11,
        "vendor-stall",
        "pack5:087"
      ],
      [
        26,
        15,
        "trade-table",
        "pack4:059"
      ],
      [
        23,
        25,
        "rest-bench",
        "pack4:058"
      ],
      [
        28,
        25,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        10,
        "unlit-lantern"
      ],
      [
        25,
        8,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West arrival gallery",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 4,
          "x1": 12,
          "z0": 4,
          "z1": 12
        },
        "target": [
          8,
          8
        ]
      },
      {
        "name": "East bazaar hall",
        "uses": [
          "square",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 20,
          "x1": 28,
          "z0": 6,
          "z1": 16
        },
        "target": [
          25,
          11
        ]
      },
      {
        "name": "South stock and rest lodge",
        "uses": [
          "stock",
          "rest"
        ],
        "bounds": {
          "x0": 21,
          "x1": 30,
          "z0": 24,
          "z1": 28
        },
        "target": [
          26,
          26
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "west entry"
      ],
      [
        "public-circulation",
        "square",
        "offset covered bridge"
      ],
      [
        "square",
        "stock",
        "rear covered neck"
      ]
    ],
    "signature": "Compact three uneven desert pavilions bent into a hooked route, separated by two narrow sheltered passages."
  },
  {
    "category": "jeweler",
    "biome": "mountain",
    "size": "large",
    "variation": 3,
    "title": "Silvercrag Horseshoe Assay Court",
    "extents": {
      "x": 82,
      "y": 10,
      "z": 71
    },
    "parts": [
      [
        3,
        4,
        25,
        22
      ],
      [
        20,
        23,
        25,
        31
      ],
      [
        8,
        32,
        42,
        47
      ],
      [
        43,
        40,
        49,
        45
      ],
      [
        50,
        31,
        76,
        57
      ],
      [
        65,
        23,
        70,
        30
      ],
      [
        54,
        4,
        76,
        22
      ],
      [
        24,
        48,
        30,
        55
      ],
      [
        10,
        56,
        39,
        65
      ]
    ],
    "partitions": [
      [
        "z",
        22,
        20,
        25,
        [
          22,
          23
        ]
      ],
      [
        "z",
        32,
        20,
        25,
        [
          22,
          23
        ]
      ],
      [
        "x",
        26,
        33,
        46,
        [
          39,
          40
        ]
      ],
      [
        "x",
        42,
        40,
        45,
        [
          42,
          43
        ]
      ],
      [
        "x",
        50,
        40,
        45,
        [
          42,
          43
        ]
      ],
      [
        "z",
        42,
        51,
        75,
        [
          64,
          65
        ]
      ],
      [
        "z",
        31,
        65,
        70,
        [
          67,
          68
        ]
      ],
      [
        "z",
        22,
        65,
        70,
        [
          67,
          68
        ]
      ],
      [
        "z",
        47,
        24,
        30,
        [
          26,
          27
        ]
      ],
      [
        "z",
        56,
        24,
        30,
        [
          26,
          27
        ]
      ],
      [
        "z",
        14,
        55,
        75,
        [
          64,
          65
        ]
      ]
    ],
    "entry": [
      [
        3,
        13
      ],
      [
        3,
        14
      ]
    ],
    "windows": [
      [
        3,
        8
      ],
      [
        3,
        19
      ],
      [
        8,
        4
      ],
      [
        20,
        4
      ],
      [
        8,
        22
      ],
      [
        25,
        9
      ],
      [
        8,
        35
      ],
      [
        8,
        44
      ],
      [
        13,
        32
      ],
      [
        16,
        47
      ],
      [
        36,
        32
      ],
      [
        40,
        47
      ],
      [
        50,
        34
      ],
      [
        56,
        31
      ],
      [
        76,
        35
      ],
      [
        76,
        48
      ],
      [
        76,
        54
      ],
      [
        55,
        57
      ],
      [
        67,
        57
      ],
      [
        54,
        8
      ],
      [
        59,
        4
      ],
      [
        70,
        4
      ],
      [
        76,
        8
      ],
      [
        76,
        18
      ],
      [
        58,
        22
      ],
      [
        10,
        59
      ],
      [
        10,
        63
      ],
      [
        17,
        65
      ],
      [
        34,
        65
      ],
      [
        39,
        60
      ]
    ],
    "posts": [
      [
        9,
        8
      ],
      [
        19,
        18
      ],
      [
        13,
        36
      ],
      [
        20,
        43
      ],
      [
        32,
        36
      ],
      [
        37,
        45
      ],
      [
        55,
        35
      ],
      [
        71,
        37
      ],
      [
        56,
        48
      ],
      [
        69,
        53
      ],
      [
        59,
        8
      ],
      [
        71,
        11
      ],
      [
        59,
        19
      ],
      [
        72,
        20
      ],
      [
        15,
        60
      ],
      [
        33,
        62
      ]
    ],
    "ridge": [
      [
        8,
        10,
        20,
        10
      ],
      [
        9,
        18,
        18,
        18
      ],
      [
        12,
        36,
        23,
        36
      ],
      [
        29,
        44,
        39,
        44
      ],
      [
        54,
        36,
        73,
        36
      ],
      [
        54,
        53,
        73,
        53
      ],
      [
        58,
        9,
        71,
        9
      ],
      [
        58,
        19,
        69,
        19
      ],
      [
        14,
        61,
        36,
        61
      ]
    ],
    "fixtures": [
      [
        9,
        13,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        9,
        "jewelry-display",
        "pack5:087"
      ],
      [
        14,
        40,
        "inspection-table",
        "pack4:059"
      ],
      [
        21,
        37,
        "display-case",
        "pack5:087"
      ],
      [
        32,
        39,
        "cutting-table",
        "pack4:059"
      ],
      [
        37,
        43,
        "stock-crate",
        "pack4:057"
      ],
      [
        55,
        38,
        "appraisal-table",
        "pack4:059"
      ],
      [
        70,
        38,
        "jewelry-display",
        "pack5:087"
      ],
      [
        56,
        52,
        "finishing-table",
        "pack4:059"
      ],
      [
        72,
        52,
        "secure-stock",
        "pack4:057"
      ],
      [
        59,
        11,
        "display-case",
        "pack5:087"
      ],
      [
        71,
        19,
        "secure-stock",
        "pack4:057"
      ],
      [
        16,
        58,
        "archive-table",
        "pack4:059"
      ],
      [
        34,
        60,
        "secure-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        13,
        18,
        "unlit-lantern"
      ],
      [
        34,
        42,
        "unlit-lantern"
      ],
      [
        60,
        48,
        "unlit-lantern"
      ],
      [
        64,
        19,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West jewel salon",
        "uses": [
          "sales-floor",
          "service-counter",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 4,
          "x1": 24,
          "z0": 5,
          "z1": 21
        },
        "target": [
          15,
          13
        ]
      },
      {
        "name": "Southwest assay room",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 9,
          "x1": 25,
          "z0": 33,
          "z1": 46
        },
        "target": [
          17,
          39
        ]
      },
      {
        "name": "Central cutting room",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 27,
          "x1": 41,
          "z0": 33,
          "z1": 46
        },
        "target": [
          34,
          40
        ]
      },
      {
        "name": "Eastern exchange",
        "uses": [
          "exhibition"
        ],
        "bounds": {
          "x0": 51,
          "x1": 75,
          "z0": 32,
          "z1": 41
        },
        "target": [
          62,
          37
        ]
      },
      {
        "name": "Eastern finishing vault",
        "uses": [
          "finishing",
          "secure-storage"
        ],
        "bounds": {
          "x0": 51,
          "x1": 75,
          "z0": 43,
          "z1": 56
        },
        "target": [
          65,
          50
        ]
      },
      {
        "name": "Northeast exhibition annex",
        "uses": [
          "display"
        ],
        "bounds": {
          "x0": 55,
          "x1": 75,
          "z0": 5,
          "z1": 13
        },
        "target": [
          65,
          10
        ]
      },
      {
        "name": "Northeast reserve",
        "uses": [
          "reserve"
        ],
        "bounds": {
          "x0": 55,
          "x1": 75,
          "z0": 15,
          "z1": 21
        },
        "target": [
          64,
          18
        ]
      },
      {
        "name": "Southern archive",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 11,
          "x1": 38,
          "z0": 57,
          "z1": 64
        },
        "target": [
          26,
          61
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
        "appraisal",
        "long south neck"
      ],
      [
        "appraisal",
        "secure-workroom",
        "screen"
      ],
      [
        "secure-workroom",
        "exhibition",
        "east bridge"
      ],
      [
        "exhibition",
        "finishing",
        "screen"
      ],
      [
        "exhibition",
        "reserve",
        "north neck"
      ],
      [
        "reserve",
        "display",
        "screen"
      ],
      [
        "secure-workroom",
        "archive",
        "south neck"
      ]
    ],
    "signature": "A horseshoe of four unequal masses around a broad exterior void, with an asymmetric south archive, screened assay galleries and long offset bridges."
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



export function getBuilderASession12(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
