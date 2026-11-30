import {repairRoof} from './session09-roof-repairs.mjs';
// S13 original commercial architecture.
const SPECS=[
  {
    "category": "butcher",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Rimecleft Winter Provisioners",
    "extents": {
      "x": 35,
      "y": 10,
      "z": 37
    },
    "parts": [
      [
        3,
        4,
        15,
        16
      ],
      [
        11,
        17,
        15,
        22
      ],
      [
        7,
        23,
        21,
        32
      ],
      [
        22,
        26,
        26,
        30
      ],
      [
        27,
        21,
        31,
        31
      ]
    ],
    "partitions": [
      [
        "z",
        16,
        11,
        15,
        [
          12,
          13
        ]
      ],
      [
        "z",
        23,
        11,
        15,
        [
          12,
          13
        ]
      ],
      [
        "x",
        21,
        26,
        30,
        [
          27,
          28
        ]
      ],
      [
        "x",
        27,
        26,
        30,
        [
          27,
          28
        ]
      ]
    ],
    "entry": [
      [
        3,
        9
      ],
      [
        3,
        10
      ]
    ],
    "windows": [
      [
        3,
        6
      ],
      [
        3,
        14
      ],
      [
        7,
        4
      ],
      [
        12,
        4
      ],
      [
        15,
        8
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
        16,
        32
      ],
      [
        20,
        32
      ],
      [
        31,
        23
      ],
      [
        31,
        28
      ],
      [
        28,
        21
      ]
    ],
    "posts": [
      [
        7,
        7
      ],
      [
        12,
        13
      ],
      [
        10,
        26
      ],
      [
        17,
        29
      ],
      [
        29,
        23
      ]
    ],
    "ridge": [
      [
        6,
        8,
        12,
        8
      ],
      [
        10,
        25,
        18,
        25
      ],
      [
        29,
        25,
        29,
        29
      ]
    ],
    "fixtures": [
      [
        7,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        12,
        6,
        "provision-display",
        "pack5:087"
      ],
      [
        10,
        29,
        "cutting-table",
        "pack4:059"
      ],
      [
        16,
        26,
        "packing-table",
        "pack4:059"
      ],
      [
        29,
        29,
        "cold-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        9,
        13,
        "unlit-lantern"
      ],
      [
        18,
        25,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Snow sheltered sales",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 14,
          "z0": 5,
          "z1": 15
        },
        "target": [
          9,
          9
        ]
      },
      {
        "name": "Preparation hall",
        "uses": [
          "butcher-workspace",
          "packing"
        ],
        "bounds": {
          "x0": 8,
          "x1": 20,
          "z0": 24,
          "z1": 31
        },
        "target": [
          14,
          27
        ]
      },
      {
        "name": "Cold reserve",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 28,
          "x1": 30,
          "z0": 22,
          "z1": 30
        },
        "target": [
          29,
          26
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west gates"
      ],
      [
        "sales-floor",
        "butcher-workspace",
        "covered neck"
      ],
      [
        "butcher-workspace",
        "cold-storage",
        "east passage"
      ]
    ],
    "signature": "Bent winter provision lodge with insulated narrow connection and separate compact cold reserve."
  },
  {
    "category": "bookshop",
    "biome": "mountain",
    "size": "large",
    "variation": 3,
    "title": "Highquill Terraced Folio Court",
    "extents": {
      "x": 88,
      "y": 10,
      "z": 74
    },
    "parts": [
      [
        4,
        5,
        23,
        28
      ],
      [
        24,
        18,
        31,
        23
      ],
      [
        32,
        9,
        49,
        33
      ],
      [
        40,
        34,
        45,
        43
      ],
      [
        29,
        44,
        59,
        58
      ],
      [
        60,
        49,
        66,
        54
      ],
      [
        67,
        37,
        82,
        65
      ],
      [
        12,
        43,
        21,
        66
      ],
      [
        22,
        50,
        28,
        55
      ]
    ],
    "partitions": [
      [
        "x",
        23,
        18,
        23,
        [
          20,
          21
        ]
      ],
      [
        "x",
        32,
        18,
        23,
        [
          20,
          21
        ]
      ],
      [
        "z",
        21,
        33,
        48,
        [
          40,
          41
        ]
      ],
      [
        "z",
        33,
        40,
        45,
        [
          42,
          43
        ]
      ],
      [
        "z",
        44,
        40,
        45,
        [
          42,
          43
        ]
      ],
      [
        "x",
        44,
        45,
        57,
        [
          51,
          52
        ]
      ],
      [
        "x",
        59,
        49,
        54,
        [
          51,
          52
        ]
      ],
      [
        "x",
        67,
        49,
        54,
        [
          51,
          52
        ]
      ],
      [
        "z",
        51,
        68,
        81,
        [
          74,
          75
        ]
      ],
      [
        "x",
        29,
        50,
        55,
        [
          52,
          53
        ]
      ],
      [
        "x",
        21,
        50,
        55,
        [
          52,
          53
        ]
      ]
    ],
    "entry": [
      [
        4,
        18
      ],
      [
        4,
        19
      ]
    ],
    "windows": [
      [
        4,
        9
      ],
      [
        4,
        25
      ],
      [
        9,
        5
      ],
      [
        18,
        5
      ],
      [
        9,
        28
      ],
      [
        19,
        28
      ],
      [
        32,
        12
      ],
      [
        39,
        9
      ],
      [
        45,
        9
      ],
      [
        49,
        14
      ],
      [
        49,
        27
      ],
      [
        36,
        33
      ],
      [
        47,
        33
      ],
      [
        29,
        47
      ],
      [
        34,
        44
      ],
      [
        35,
        58
      ],
      [
        50,
        58
      ],
      [
        55,
        44
      ],
      [
        59,
        46
      ],
      [
        67,
        40
      ],
      [
        73,
        37
      ],
      [
        79,
        37
      ],
      [
        82,
        41
      ],
      [
        82,
        61
      ],
      [
        75,
        65
      ],
      [
        12,
        47
      ],
      [
        12,
        62
      ],
      [
        16,
        66
      ],
      [
        19,
        66
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        18,
        24
      ],
      [
        36,
        13
      ],
      [
        45,
        15
      ],
      [
        36,
        26
      ],
      [
        45,
        29
      ],
      [
        33,
        48
      ],
      [
        40,
        55
      ],
      [
        49,
        48
      ],
      [
        55,
        55
      ],
      [
        71,
        42
      ],
      [
        78,
        46
      ],
      [
        71,
        57
      ],
      [
        78,
        61
      ],
      [
        16,
        48
      ],
      [
        17,
        60
      ]
    ],
    "ridge": [
      [
        8,
        12,
        20,
        12
      ],
      [
        8,
        23,
        20,
        23
      ],
      [
        36,
        15,
        45,
        15
      ],
      [
        36,
        28,
        45,
        28
      ],
      [
        33,
        49,
        40,
        49
      ],
      [
        48,
        54,
        55,
        54
      ],
      [
        71,
        43,
        78,
        43
      ],
      [
        71,
        60,
        78,
        60
      ],
      [
        16,
        48,
        16,
        62
      ]
    ],
    "fixtures": [
      [
        9,
        18,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        10,
        "book-display",
        "pack5:087"
      ],
      [
        10,
        24,
        "book-display",
        "pack5:087"
      ],
      [
        36,
        16,
        "reading-table",
        "pack4:059"
      ],
      [
        44,
        18,
        "bookshelf",
        "pack5:087"
      ],
      [
        37,
        28,
        "copying-table",
        "pack4:059"
      ],
      [
        46,
        25,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        52,
        "reading-bench",
        "pack4:058"
      ],
      [
        53,
        50,
        "bookshelf",
        "pack5:087"
      ],
      [
        55,
        56,
        "archive-stock",
        "pack4:057"
      ],
      [
        72,
        45,
        "study-table",
        "pack4:059"
      ],
      [
        77,
        58,
        "archive-stock",
        "pack4:057"
      ],
      [
        16,
        55,
        "reading-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        15,
        24,
        "unlit-lantern"
      ],
      [
        42,
        25,
        "unlit-lantern"
      ],
      [
        38,
        51,
        "unlit-lantern"
      ],
      [
        74,
        60,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West book exchange",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "x1": 22,
          "z0": 6,
          "z1": 27
        },
        "target": [
          14,
          18
        ]
      },
      {
        "name": "North reading gallery",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 33,
          "x1": 48,
          "z0": 10,
          "z1": 20
        },
        "target": [
          41,
          14
        ]
      },
      {
        "name": "Copying pavilion",
        "uses": [
          "copying"
        ],
        "bounds": {
          "x0": 33,
          "x1": 48,
          "z0": 22,
          "z1": 32
        },
        "target": [
          41,
          26
        ]
      },
      {
        "name": "Central reading court",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 30,
          "x1": 43,
          "z0": 45,
          "z1": 57
        },
        "target": [
          37,
          49
        ]
      },
      {
        "name": "Central reserve",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 45,
          "x1": 58,
          "z0": 45,
          "z1": 57
        },
        "target": [
          52,
          53
        ]
      },
      {
        "name": "Eastern study lodge",
        "uses": [
          "study"
        ],
        "bounds": {
          "x0": 68,
          "x1": 81,
          "z0": 38,
          "z1": 50
        },
        "target": [
          75,
          44
        ]
      },
      {
        "name": "Eastern archive",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 68,
          "x1": 81,
          "z0": 52,
          "z1": 64
        },
        "target": [
          75,
          57
        ]
      },
      {
        "name": "Southwest quiet room",
        "uses": [
          "rest"
        ],
        "bounds": {
          "x0": 13,
          "x1": 20,
          "z0": 44,
          "z1": 65
        },
        "target": [
          17,
          56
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
        "upper link"
      ],
      [
        "reading-area",
        "copying",
        "screen"
      ],
      [
        "copying",
        "bookshelves",
        "long descending neck"
      ],
      [
        "bookshelves",
        "archive",
        "central screen"
      ],
      [
        "archive",
        "study",
        "east link"
      ],
      [
        "study",
        "storage",
        "screen"
      ],
      [
        "bookshelves",
        "rest",
        "west neck"
      ]
    ],
    "signature": "Mountain folio exchange with a descending offset procession, distinct long eastern study and archive lodge and quiet southwestern wing."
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




export function getBuilderASession13(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
