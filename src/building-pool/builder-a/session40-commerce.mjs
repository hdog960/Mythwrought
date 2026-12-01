import {repairRoof} from './session09-roof-repairs.mjs';
// S40 isolated original coordinate plans.
const SPECS=[
  {
    "category": "bakery",
    "biome": "mountain",
    "size": "medium",
    "variation": 4,
    "title": "Stonewhisk Terrace Bakery",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        6,
        7,
        37,
        21
      ],
      [
        18,
        22,
        28,
        35
      ],
      [
        7,
        36,
        28,
        50
      ],
      [
        29,
        41,
        51,
        50
      ],
      [
        43,
        26,
        58,
        40
      ]
    ],
    "partitions": [
      [
        "z",
        21,
        18,
        28,
        [
          22,
          23
        ]
      ],
      [
        "z",
        36,
        18,
        28,
        [
          22,
          23
        ]
      ],
      [
        "x",
        28,
        41,
        50,
        [
          45,
          46
        ]
      ],
      [
        "z",
        40,
        43,
        51,
        [
          46,
          47
        ]
      ]
    ],
    "entry": [
      [
        20,
        7
      ],
      [
        21,
        7
      ]
    ],
    "posts": [
      [
        11,
        12
      ],
      [
        22,
        13
      ],
      [
        32,
        12
      ],
      [
        12,
        17
      ],
      [
        32,
        17
      ],
      [
        21,
        27
      ],
      [
        25,
        32
      ],
      [
        12,
        40
      ],
      [
        22,
        44
      ],
      [
        15,
        46
      ],
      [
        34,
        45
      ],
      [
        46,
        45
      ],
      [
        47,
        30
      ],
      [
        54,
        35
      ]
    ],
    "ridge": [
      [
        8,
        9,
        35,
        9
      ],
      [
        8,
        19,
        35,
        19
      ],
      [
        20,
        24,
        26,
        24
      ],
      [
        9,
        38,
        26,
        38
      ],
      [
        9,
        48,
        26,
        48
      ],
      [
        31,
        48,
        49,
        48
      ],
      [
        45,
        28,
        56,
        28
      ]
    ],
    "fixtures": [
      [
        10,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        32,
        15,
        "bread-display",
        "pack5:087"
      ],
      [
        49,
        33,
        "oven",
        "pack5:090"
      ],
      [
        17,
        42,
        "preparation-table",
        "pack4:059"
      ],
      [
        34,
        47,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        15,
        "unlit-lantern"
      ],
      [
        35,
        16,
        "unlit-lantern"
      ],
      [
        20,
        31,
        "unlit-lantern"
      ],
      [
        9,
        44,
        "unlit-lantern"
      ],
      [
        48,
        43,
        "unlit-lantern"
      ],
      [
        56,
        37,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Broad terrace sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 8,
          "x1": 36,
          "z1": 20
        },
        "target": [
          25,
          15
        ]
      },
      {
        "name": "Lower kneading court",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 8,
          "z0": 37,
          "x1": 27,
          "z1": 49
        },
        "target": [
          18,
          45
        ]
      },
      {
        "name": "Remote oven hall",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 44,
          "z0": 27,
          "x1": 57,
          "z1": 39
        },
        "target": [
          51,
          36
        ]
      },
      {
        "name": "Flour transit reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 29,
          "z0": 42,
          "x1": 50,
          "z1": 49
        },
        "target": [
          40,
          45
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired door"
      ],
      [
        "sales-floor",
        "food-preparation",
        "narrow south gallery"
      ],
      [
        "food-preparation",
        "storage",
        "east double passage"
      ],
      [
        "storage",
        "oven",
        "north return passage"
      ]
    ],
    "signature": "A wide upper customer terrace connected by a narrow gallery to a lower preparation court, with an elongated stock passage turning back north to the remote oven hall.",
    "windows": [
      [
        6,
        8
      ],
      [
        6,
        13
      ],
      [
        6,
        18
      ],
      [
        7,
        21
      ],
      [
        9,
        7
      ],
      [
        12,
        21
      ],
      [
        14,
        7
      ],
      [
        17,
        21
      ],
      [
        19,
        7
      ],
      [
        24,
        7
      ],
      [
        29,
        7
      ],
      [
        32,
        21
      ],
      [
        34,
        7
      ],
      [
        37,
        11
      ],
      [
        37,
        16
      ],
      [
        18,
        24
      ],
      [
        18,
        29
      ],
      [
        18,
        34
      ],
      [
        28,
        24
      ],
      [
        28,
        29
      ],
      [
        28,
        34
      ],
      [
        7,
        41
      ],
      [
        7,
        46
      ],
      [
        10,
        50
      ],
      [
        12,
        36
      ],
      [
        15,
        50
      ],
      [
        17,
        36
      ],
      [
        20,
        50
      ],
      [
        25,
        50
      ],
      [
        28,
        39
      ],
      [
        30,
        50
      ],
      [
        32,
        41
      ],
      [
        35,
        50
      ],
      [
        37,
        41
      ],
      [
        40,
        50
      ],
      [
        42,
        41
      ],
      [
        45,
        50
      ],
      [
        50,
        50
      ],
      [
        51,
        43
      ],
      [
        51,
        48
      ],
      [
        43,
        29
      ],
      [
        43,
        34
      ],
      [
        43,
        39
      ],
      [
        47,
        26
      ],
      [
        52,
        26
      ],
      [
        55,
        40
      ],
      [
        57,
        26
      ],
      [
        58,
        29
      ],
      [
        58,
        34
      ],
      [
        58,
        39
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "snow",
    "size": "large",
    "variation": 1,
    "title": "Frostbloom Twin Court Apothecary",
    "extents": {
      "x": 96,
      "y": 10,
      "z": 88
    },
    "parts": [
      [
        9,
        8,
        35,
        26
      ],
      [
        36,
        15,
        64,
        26
      ],
      [
        65,
        8,
        84,
        34
      ],
      [
        20,
        27,
        35,
        58
      ],
      [
        36,
        45,
        61,
        58
      ],
      [
        62,
        35,
        84,
        58
      ],
      [
        44,
        59,
        70,
        76
      ]
    ],
    "partitions": [
      [
        "x",
        35,
        15,
        26,
        [
          20,
          21
        ]
      ],
      [
        "x",
        64,
        15,
        26,
        [
          20,
          21
        ]
      ],
      [
        "z",
        26,
        20,
        35,
        [
          27,
          28
        ]
      ],
      [
        "x",
        35,
        45,
        58,
        [
          51,
          52
        ]
      ],
      [
        "x",
        61,
        45,
        58,
        [
          51,
          52
        ]
      ],
      [
        "z",
        34,
        65,
        84,
        [
          73,
          74
        ]
      ],
      [
        "z",
        58,
        44,
        70,
        [
          53,
          54
        ]
      ]
    ],
    "entry": [
      [
        22,
        8
      ],
      [
        23,
        8
      ]
    ],
    "posts": [
      [
        14,
        13
      ],
      [
        23,
        16
      ],
      [
        31,
        21
      ],
      [
        13,
        22
      ],
      [
        42,
        19
      ],
      [
        52,
        22
      ],
      [
        60,
        19
      ],
      [
        70,
        13
      ],
      [
        79,
        18
      ],
      [
        70,
        29
      ],
      [
        79,
        29
      ],
      [
        24,
        32
      ],
      [
        31,
        37
      ],
      [
        25,
        47
      ],
      [
        31,
        53
      ],
      [
        41,
        49
      ],
      [
        50,
        54
      ],
      [
        56,
        49
      ],
      [
        67,
        41
      ],
      [
        78,
        42
      ],
      [
        69,
        51
      ],
      [
        79,
        54
      ],
      [
        49,
        64
      ],
      [
        58,
        70
      ],
      [
        65,
        65
      ]
    ],
    "ridge": [
      [
        11,
        10,
        33,
        10
      ],
      [
        11,
        24,
        33,
        24
      ],
      [
        38,
        17,
        62,
        17
      ],
      [
        67,
        10,
        82,
        10
      ],
      [
        82,
        12,
        82,
        32
      ],
      [
        22,
        29,
        22,
        56
      ],
      [
        38,
        56,
        59,
        56
      ],
      [
        64,
        37,
        82,
        37
      ],
      [
        64,
        56,
        82,
        56
      ],
      [
        46,
        74,
        68,
        74
      ]
    ],
    "fixtures": [
      [
        13,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        29,
        13,
        "vial-display",
        "pack5:087"
      ],
      [
        74,
        25,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        27,
        40,
        "preparation-table",
        "pack4:059"
      ],
      [
        52,
        50,
        "stock-crate",
        "pack4:057"
      ],
      [
        60,
        68,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        11,
        20,
        "unlit-lantern"
      ],
      [
        33,
        15,
        "unlit-lantern"
      ],
      [
        46,
        24,
        "unlit-lantern"
      ],
      [
        80,
        11,
        "unlit-lantern"
      ],
      [
        22,
        37,
        "unlit-lantern"
      ],
      [
        33,
        54,
        "unlit-lantern"
      ],
      [
        65,
        45,
        "unlit-lantern"
      ],
      [
        82,
        50,
        "unlit-lantern"
      ],
      [
        47,
        71,
        "unlit-lantern"
      ],
      [
        67,
        73,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northwest customer chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 10,
          "z0": 9,
          "x1": 34,
          "z1": 25
        },
        "target": [
          25,
          20
        ]
      },
      {
        "name": "Northeast still chamber",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 66,
          "z0": 9,
          "x1": 83,
          "z1": 33
        },
        "target": [
          75,
          28
        ]
      },
      {
        "name": "West preparation wing",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 21,
          "z0": 28,
          "x1": 34,
          "z1": 57
        },
        "target": [
          28,
          45
        ]
      },
      {
        "name": "South stock chamber",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 45,
          "z0": 60,
          "x1": 69,
          "z1": 75
        },
        "target": [
          55,
          68
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north double entrance"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "north cross gallery or west preparation wing"
      ],
      [
        "alchemy-workspace",
        "storage",
        "south cross gallery and rear gate"
      ]
    ],
    "signature": "An enclosed loop around a large open-air snow court with independently accessible east and west alchemy wings and a substantial southern stock annex.",
    "windows": [
      [
        9,
        12
      ],
      [
        9,
        17
      ],
      [
        9,
        22
      ],
      [
        11,
        8
      ],
      [
        12,
        26
      ],
      [
        16,
        8
      ],
      [
        17,
        26
      ],
      [
        21,
        8
      ],
      [
        26,
        8
      ],
      [
        31,
        8
      ],
      [
        35,
        10
      ],
      [
        37,
        26
      ],
      [
        40,
        15
      ],
      [
        42,
        26
      ],
      [
        45,
        15
      ],
      [
        47,
        26
      ],
      [
        50,
        15
      ],
      [
        52,
        26
      ],
      [
        55,
        15
      ],
      [
        57,
        26
      ],
      [
        60,
        15
      ],
      [
        62,
        26
      ],
      [
        65,
        10
      ],
      [
        65,
        30
      ],
      [
        66,
        8
      ],
      [
        71,
        8
      ],
      [
        76,
        8
      ],
      [
        81,
        8
      ],
      [
        84,
        12
      ],
      [
        84,
        17
      ],
      [
        84,
        22
      ],
      [
        84,
        27
      ],
      [
        84,
        32
      ],
      [
        20,
        30
      ],
      [
        20,
        35
      ],
      [
        20,
        40
      ],
      [
        20,
        45
      ],
      [
        20,
        50
      ],
      [
        20,
        55
      ],
      [
        21,
        58
      ],
      [
        26,
        58
      ],
      [
        31,
        58
      ],
      [
        35,
        30
      ],
      [
        35,
        35
      ],
      [
        35,
        40
      ],
      [
        36,
        58
      ],
      [
        40,
        45
      ],
      [
        41,
        58
      ],
      [
        45,
        45
      ],
      [
        50,
        45
      ],
      [
        55,
        45
      ],
      [
        60,
        45
      ],
      [
        62,
        36
      ],
      [
        62,
        41
      ],
      [
        71,
        58
      ],
      [
        76,
        58
      ],
      [
        81,
        58
      ],
      [
        84,
        37
      ],
      [
        84,
        42
      ],
      [
        84,
        47
      ],
      [
        84,
        52
      ],
      [
        84,
        57
      ],
      [
        44,
        62
      ],
      [
        44,
        67
      ],
      [
        44,
        72
      ],
      [
        47,
        76
      ],
      [
        52,
        76
      ],
      [
        57,
        76
      ],
      [
        62,
        76
      ],
      [
        67,
        76
      ],
      [
        70,
        60
      ],
      [
        70,
        65
      ],
      [
        70,
        70
      ],
      [
        70,
        75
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
export function getBuilderASession40(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
