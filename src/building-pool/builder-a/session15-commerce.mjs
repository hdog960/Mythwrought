import {repairRoof} from './session09-roof-repairs.mjs';
// S15 original commercial architecture; isolated source candidates.
const SPECS=[
  {
    "category": "market-square",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Frostbell Switchback Winter Market",
    "extents": {
      "x": 41,
      "y": 10,
      "z": 35
    },
    "parts": [
      [
        3,
        3,
        14,
        14
      ],
      [
        15,
        7,
        24,
        11
      ],
      [
        25,
        4,
        36,
        22
      ],
      [
        17,
        18,
        24,
        22
      ],
      [
        8,
        18,
        16,
        30
      ]
    ],
    "partitions": [
      [
        "x",
        14,
        7,
        11,
        [
          8,
          9
        ]
      ],
      [
        "x",
        25,
        7,
        11,
        [
          8,
          9
        ]
      ],
      [
        "x",
        25,
        18,
        22,
        [
          19,
          20
        ]
      ],
      [
        "x",
        16,
        18,
        22,
        [
          19,
          20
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
        12
      ],
      [
        7,
        3
      ],
      [
        11,
        3
      ],
      [
        7,
        14
      ],
      [
        11,
        14
      ],
      [
        28,
        4
      ],
      [
        33,
        4
      ],
      [
        36,
        7
      ],
      [
        36,
        14
      ],
      [
        36,
        19
      ],
      [
        30,
        22
      ],
      [
        8,
        21
      ],
      [
        8,
        27
      ],
      [
        12,
        30
      ],
      [
        16,
        27
      ]
    ],
    "posts": [
      [
        7,
        6
      ],
      [
        11,
        11
      ],
      [
        28,
        9
      ],
      [
        33,
        16
      ],
      [
        12,
        23
      ]
    ],
    "ridge": [
      [
        6,
        5,
        11,
        5
      ],
      [
        28,
        7,
        28,
        15
      ],
      [
        11,
        24,
        11,
        27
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
        "merchant-display",
        "pack5:087"
      ],
      [
        29,
        12,
        "trade-table",
        "pack4:059"
      ],
      [
        34,
        19,
        "stock-crate",
        "pack4:057"
      ],
      [
        11,
        27,
        "trade-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        10,
        10,
        "unlit-lantern"
      ],
      [
        30,
        17,
        "unlit-lantern"
      ],
      [
        14,
        25,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West public exchange",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 13,
          "z0": 4,
          "z1": 13
        },
        "target": [
          8,
          9
        ]
      },
      {
        "name": "East sheltered trading hall",
        "uses": [
          "merchant-stalls",
          "public-circulation"
        ],
        "bounds": {
          "x0": 26,
          "x1": 35,
          "z0": 5,
          "z1": 21
        },
        "target": [
          31,
          13
        ]
      },
      {
        "name": "Southwest reserve annex",
        "uses": [
          "storage",
          "goods-dispatch"
        ],
        "bounds": {
          "x0": 9,
          "x1": 15,
          "z0": 19,
          "z1": 29
        },
        "target": [
          13,
          22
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
        "merchant-stalls",
        "upper switchback throat"
      ],
      [
        "merchant-stalls",
        "storage",
        "lower return throat"
      ]
    ],
    "signature": "Three unequal sheltered market wings on two offset narrow links, leaving a wide snow court between the arrival hall and southwest reserve; opposed trading and supply routes."
  },
  {
    "category": "tailor",
    "biome": "temperate",
    "size": "medium",
    "variation": 4,
    "title": "Larkspindle Three-Finger Cloth Exchange",
    "extents": {
      "x": 62,
      "y": 10,
      "z": 41
    },
    "parts": [
      [
        5,
        4,
        37,
        15
      ],
      [
        5,
        16,
        15,
        36
      ],
      [
        20,
        16,
        29,
        27
      ],
      [
        33,
        16,
        47,
        34
      ],
      [
        48,
        24,
        57,
        31
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        6,
        14,
        [
          9,
          10
        ]
      ],
      [
        "z",
        15,
        21,
        28,
        [
          24,
          25
        ]
      ],
      [
        "z",
        15,
        33,
        36,
        [
          34,
          35
        ]
      ],
      [
        "x",
        47,
        24,
        31,
        [
          27,
          28
        ]
      ]
    ],
    "entry": [
      [
        20,
        4
      ],
      [
        21,
        4
      ]
    ],
    "windows": [
      [
        5,
        8
      ],
      [
        5,
        12
      ],
      [
        9,
        4
      ],
      [
        15,
        4
      ],
      [
        28,
        4
      ],
      [
        34,
        4
      ],
      [
        37,
        8
      ],
      [
        37,
        12
      ],
      [
        17,
        15
      ],
      [
        31,
        15
      ],
      [
        5,
        20
      ],
      [
        5,
        28
      ],
      [
        5,
        34
      ],
      [
        10,
        36
      ],
      [
        15,
        23
      ],
      [
        15,
        32
      ],
      [
        20,
        20
      ],
      [
        29,
        20
      ],
      [
        24,
        27
      ],
      [
        33,
        21
      ],
      [
        33,
        29
      ],
      [
        40,
        16
      ],
      [
        45,
        16
      ],
      [
        47,
        20
      ],
      [
        38,
        34
      ],
      [
        44,
        34
      ],
      [
        57,
        26
      ],
      [
        57,
        29
      ],
      [
        52,
        24
      ],
      [
        52,
        31
      ]
    ],
    "posts": [
      [
        10,
        8
      ],
      [
        16,
        11
      ],
      [
        26,
        9
      ],
      [
        33,
        10
      ],
      [
        10,
        22
      ],
      [
        10,
        31
      ],
      [
        24,
        22
      ],
      [
        37,
        21
      ],
      [
        43,
        29
      ],
      [
        52,
        27
      ]
    ],
    "ridge": [
      [
        8,
        7,
        17,
        7
      ],
      [
        25,
        7,
        34,
        7
      ],
      [
        9,
        19,
        9,
        32
      ],
      [
        23,
        19,
        23,
        24
      ],
      [
        40,
        19,
        40,
        30
      ],
      [
        50,
        26,
        55,
        26
      ]
    ],
    "fixtures": [
      [
        12,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        29,
        11,
        "garment-display",
        "pack5:087"
      ],
      [
        8,
        21,
        "fitting-bench",
        "pack4:058"
      ],
      [
        12,
        30,
        "cutting-table",
        "pack4:059"
      ],
      [
        26,
        23,
        "fabric-display",
        "pack5:087"
      ],
      [
        39,
        23,
        "loom-table",
        "pack4:059"
      ],
      [
        44,
        31,
        "dye-table",
        "pack4:059"
      ],
      [
        54,
        28,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        8,
        "unlit-lantern"
      ],
      [
        10,
        25,
        "unlit-lantern"
      ],
      [
        22,
        23,
        "unlit-lantern"
      ],
      [
        42,
        24,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long frontage cloth exchange",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 6,
          "x1": 36,
          "z0": 5,
          "z1": 14
        },
        "target": [
          21,
          10
        ]
      },
      {
        "name": "West measuring and cutting finger",
        "uses": [
          "fitting-area",
          "cutting"
        ],
        "bounds": {
          "x0": 6,
          "x1": 14,
          "z0": 16,
          "z1": 35
        },
        "target": [
          11,
          26
        ]
      },
      {
        "name": "Short middle textile reserve",
        "uses": [
          "fabric-stock"
        ],
        "bounds": {
          "x0": 21,
          "x1": 28,
          "z0": 16,
          "z1": 26
        },
        "target": [
          24,
          24
        ]
      },
      {
        "name": "East production wing",
        "uses": [
          "weaving",
          "dye-preparation"
        ],
        "bounds": {
          "x0": 34,
          "x1": 46,
          "z0": 16,
          "z1": 33
        },
        "target": [
          41,
          26
        ]
      },
      {
        "name": "Offset dispatch annex",
        "uses": [
          "storage",
          "dispatch"
        ],
        "bounds": {
          "x0": 48,
          "x1": 56,
          "z0": 25,
          "z1": 30
        },
        "target": [
          53,
          26
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired entry"
      ],
      [
        "sales-floor",
        "fitting-area",
        "west screen"
      ],
      [
        "sales-floor",
        "fabric-stock",
        "central screen"
      ],
      [
        "sales-floor",
        "weaving",
        "east throat"
      ],
      [
        "weaving",
        "dispatch",
        "side annex"
      ]
    ],
    "signature": "Broad market frontage with three unequal south fingers and a sideways dispatch annex, separated by two open garden slots; public cloth sales are distinct from cutting and dye production."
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





export function getBuilderASession15(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
