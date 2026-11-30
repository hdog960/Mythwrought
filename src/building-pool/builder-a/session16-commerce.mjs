import {repairRoof} from './session09-roof-repairs.mjs';
// S16 original commercial architecture; isolated source candidates.
const SPECS=[
  {
    "category": "market-square",
    "biome": "mountain",
    "size": "medium",
    "variation": 4,
    "title": "Cairnspire Zigzag Caravan Exchange",
    "extents": {
      "x": 67,
      "y": 10,
      "z": 50
    },
    "parts": [
      [
        4,
        5,
        23,
        20
      ],
      [
        24,
        10,
        34,
        16
      ],
      [
        35,
        6,
        49,
        27
      ],
      [
        28,
        28,
        43,
        34
      ],
      [
        10,
        28,
        27,
        43
      ],
      [
        44,
        31,
        57,
        35
      ],
      [
        58,
        25,
        63,
        44
      ]
    ],
    "partitions": [
      [
        "x",
        23,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        35,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "z",
        27,
        35,
        43,
        [
          38,
          39
        ]
      ],
      [
        "x",
        28,
        28,
        34,
        [
          31,
          32
        ]
      ],
      [
        "x",
        43,
        31,
        34,
        [
          32,
          33
        ]
      ],
      [
        "x",
        58,
        31,
        35,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        4,
        12
      ],
      [
        4,
        13
      ]
    ],
    "windows": [
      [
        4,
        7
      ],
      [
        4,
        17
      ],
      [
        8,
        5
      ],
      [
        17,
        5
      ],
      [
        22,
        5
      ],
      [
        9,
        20
      ],
      [
        19,
        20
      ],
      [
        35,
        8
      ],
      [
        40,
        6
      ],
      [
        46,
        6
      ],
      [
        49,
        9
      ],
      [
        49,
        19
      ],
      [
        49,
        24
      ],
      [
        46,
        27
      ],
      [
        30,
        34
      ],
      [
        10,
        30
      ],
      [
        10,
        39
      ],
      [
        17,
        43
      ],
      [
        24,
        43
      ],
      [
        27,
        38
      ],
      [
        58,
        26
      ],
      [
        63,
        29
      ],
      [
        63,
        36
      ],
      [
        63,
        41
      ],
      [
        60,
        44
      ]
    ],
    "posts": [
      [
        9,
        9
      ],
      [
        17,
        16
      ],
      [
        29,
        13
      ],
      [
        40,
        11
      ],
      [
        45,
        22
      ],
      [
        34,
        31
      ],
      [
        15,
        33
      ],
      [
        22,
        38
      ],
      [
        49,
        33
      ],
      [
        60,
        28
      ],
      [
        60,
        40
      ]
    ],
    "ridge": [
      [
        8,
        7,
        19,
        7
      ],
      [
        38,
        10,
        38,
        23
      ],
      [
        12,
        39,
        24,
        39
      ],
      [
        59,
        28,
        59,
        40
      ]
    ],
    "fixtures": [
      [
        8,
        13,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        10,
        "ore-display",
        "pack5:087"
      ],
      [
        39,
        16,
        "merchant-table",
        "pack4:059"
      ],
      [
        45,
        24,
        "supply-crate",
        "pack4:057"
      ],
      [
        15,
        37,
        "caravan-stock",
        "pack4:057"
      ],
      [
        24,
        31,
        "trade-bench",
        "pack4:058"
      ],
      [
        60,
        34,
        "ledger-counter",
        "pack5:086"
      ]
    ],
    "decor": [
      [
        12,
        16,
        "unlit-lantern"
      ],
      [
        42,
        15,
        "unlit-lantern"
      ],
      [
        19,
        32,
        "unlit-lantern"
      ],
      [
        61,
        38,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West arrival exchange",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "x1": 22,
          "z0": 6,
          "z1": 19
        },
        "target": [
          13,
          12
        ]
      },
      {
        "name": "High ore exchange",
        "uses": [
          "merchant-stalls",
          "public-circulation"
        ],
        "bounds": {
          "x0": 36,
          "x1": 48,
          "z0": 7,
          "z1": 26
        },
        "target": [
          42,
          19
        ]
      },
      {
        "name": "Lower caravan reserve",
        "uses": [
          "storage",
          "goods-dispatch"
        ],
        "bounds": {
          "x0": 11,
          "x1": 26,
          "z0": 29,
          "z1": 42
        },
        "target": [
          19,
          36
        ]
      },
      {
        "name": "East narrow ledger tower",
        "uses": [
          "merchant-stalls",
          "service-counter"
        ],
        "bounds": {
          "x0": 59,
          "x1": 62,
          "z0": 26,
          "z1": 43
        },
        "target": [
          61,
          32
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
        "merchant-stalls",
        "upper neck"
      ],
      [
        "merchant-stalls",
        "storage",
        "southern return"
      ],
      [
        "merchant-stalls",
        "service-counter",
        "eastern neck"
      ]
    ],
    "signature": "Zigzag trade halls climb across an offset chain of mountain terraces around two open courts; a slender far-side ledger tower anchors the southern arm."
  },
  {
    "category": "jeweler",
    "biome": "enchanted-forest",
    "size": "medium",
    "variation": 1,
    "title": "Mothglass Forked Jewel Atelier",
    "extents": {
      "x": 58,
      "y": 10,
      "z": 49
    },
    "parts": [
      [
        6,
        5,
        18,
        38
      ],
      [
        19,
        16,
        28,
        22
      ],
      [
        29,
        8,
        44,
        27
      ],
      [
        37,
        28,
        44,
        34
      ],
      [
        29,
        35,
        52,
        43
      ],
      [
        45,
        18,
        52,
        23
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        16,
        22,
        [
          18,
          19
        ]
      ],
      [
        "x",
        29,
        16,
        22,
        [
          18,
          19
        ]
      ],
      [
        "z",
        27,
        37,
        44,
        [
          40,
          41
        ]
      ],
      [
        "z",
        35,
        37,
        44,
        [
          40,
          41
        ]
      ],
      [
        "x",
        44,
        18,
        23,
        [
          20,
          21
        ]
      ],
      [
        "z",
        25,
        7,
        17,
        [
          11,
          12
        ]
      ]
    ],
    "entry": [
      [
        6,
        17
      ],
      [
        6,
        18
      ]
    ],
    "windows": [
      [
        6,
        9
      ],
      [
        6,
        13
      ],
      [
        6,
        23
      ],
      [
        6,
        31
      ],
      [
        6,
        36
      ],
      [
        10,
        5
      ],
      [
        15,
        5
      ],
      [
        18,
        9
      ],
      [
        18,
        13
      ],
      [
        18,
        29
      ],
      [
        18,
        35
      ],
      [
        10,
        38
      ],
      [
        15,
        38
      ],
      [
        29,
        10
      ],
      [
        34,
        8
      ],
      [
        41,
        8
      ],
      [
        44,
        11
      ],
      [
        44,
        15
      ],
      [
        29,
        25
      ],
      [
        32,
        27
      ],
      [
        37,
        31
      ],
      [
        44,
        31
      ],
      [
        29,
        37
      ],
      [
        29,
        40
      ],
      [
        33,
        43
      ],
      [
        41,
        43
      ],
      [
        49,
        43
      ],
      [
        52,
        37
      ],
      [
        52,
        40
      ],
      [
        52,
        20
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        14,
        20
      ],
      [
        10,
        30
      ],
      [
        14,
        35
      ],
      [
        33,
        12
      ],
      [
        40,
        15
      ],
      [
        34,
        23
      ],
      [
        40,
        31
      ],
      [
        33,
        39
      ],
      [
        46,
        39
      ],
      [
        49,
        20
      ]
    ],
    "ridge": [
      [
        9,
        8,
        9,
        23
      ],
      [
        15,
        28,
        15,
        36
      ],
      [
        32,
        11,
        42,
        11
      ],
      [
        32,
        40,
        48,
        40
      ]
    ],
    "fixtures": [
      [
        10,
        17,
        "service-counter",
        "pack5:086"
      ],
      [
        14,
        8,
        "gem-display",
        "pack5:087"
      ],
      [
        10,
        28,
        "cutting-table",
        "pack4:059"
      ],
      [
        14,
        33,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        16,
        "assay-table",
        "pack4:059"
      ],
      [
        41,
        22,
        "gem-display",
        "pack5:087"
      ],
      [
        34,
        37,
        "polishing-table",
        "pack4:059"
      ],
      [
        48,
        41,
        "reserve-crate",
        "pack4:057"
      ],
      [
        50,
        21,
        "curio-display",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        12,
        21,
        "unlit-lantern"
      ],
      [
        36,
        14,
        "unlit-lantern"
      ],
      [
        40,
        38,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long west jewel showroom",
        "uses": [
          "sales-floor",
          "service-counter",
          "gem-display"
        ],
        "bounds": {
          "x0": 7,
          "x1": 17,
          "z0": 6,
          "z1": 24
        },
        "target": [
          12,
          17
        ]
      },
      {
        "name": "South cutting workshop",
        "uses": [
          "cutting",
          "workshop"
        ],
        "bounds": {
          "x0": 7,
          "x1": 17,
          "z0": 26,
          "z1": 37
        },
        "target": [
          12,
          31
        ]
      },
      {
        "name": "East assay gallery",
        "uses": [
          "assay",
          "gem-display"
        ],
        "bounds": {
          "x0": 30,
          "x1": 43,
          "z0": 9,
          "z1": 26
        },
        "target": [
          37,
          19
        ]
      },
      {
        "name": "Low polishing reserve",
        "uses": [
          "polishing",
          "storage"
        ],
        "bounds": {
          "x0": 30,
          "x1": 51,
          "z0": 36,
          "z1": 42
        },
        "target": [
          41,
          39
        ]
      },
      {
        "name": "Short curio annex",
        "uses": [
          "gem-display"
        ],
        "bounds": {
          "x0": 45,
          "x1": 51,
          "z0": 19,
          "z1": 22
        },
        "target": [
          47,
          21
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
        "cutting",
        "south screen"
      ],
      [
        "sales-floor",
        "assay",
        "east bridge"
      ],
      [
        "assay",
        "polishing",
        "southern covered neck"
      ],
      [
        "assay",
        "gem-display",
        "east spur"
      ]
    ],
    "signature": "An unequal fork of jewelry chambers framing an open forest garden, long west showroom, floating-looking covered east necks and a broad lower polishing reserve."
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





export function getBuilderASession16(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
