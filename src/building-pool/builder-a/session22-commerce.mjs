import {repairRoof} from './session09-roof-repairs.mjs';
// S22 isolated original 2A and 2B commercial source.
const SPECS=[
  {
    "category": "butcher",
    "biome": "mountain",
    "size": "large",
    "variation": 3,
    "title": "Stoneglen Highpass Provision Depot",
    "extents": {
      "x": 86,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        5,
        10,
        25,
        37
      ],
      [
        26,
        18,
        36,
        24
      ],
      [
        37,
        5,
        55,
        30
      ],
      [
        44,
        31,
        50,
        39
      ],
      [
        31,
        40,
        61,
        57
      ],
      [
        62,
        46,
        70,
        52
      ],
      [
        71,
        32,
        81,
        58
      ]
    ],
    "partitions": [
      [
        "x",
        25,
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
        30,
        44,
        50,
        [
          46,
          47
        ]
      ],
      [
        "z",
        40,
        44,
        50,
        [
          46,
          47
        ]
      ],
      [
        "x",
        61,
        46,
        52,
        [
          48,
          49
        ]
      ],
      [
        "x",
        71,
        46,
        52,
        [
          48,
          49
        ]
      ],
      [
        "z",
        26,
        6,
        24,
        [
          14,
          15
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
        14
      ],
      [
        21,
        14
      ],
      [
        9,
        23
      ],
      [
        21,
        23
      ],
      [
        9,
        33
      ],
      [
        21,
        33
      ],
      [
        41,
        9
      ],
      [
        51,
        9
      ],
      [
        41,
        26
      ],
      [
        51,
        26
      ],
      [
        35,
        44
      ],
      [
        57,
        44
      ],
      [
        35,
        53
      ],
      [
        57,
        53
      ],
      [
        75,
        36
      ],
      [
        77,
        43
      ],
      [
        75,
        54
      ]
    ],
    "ridge": [
      [
        7,
        12,
        23,
        12
      ],
      [
        7,
        35,
        23,
        35
      ],
      [
        39,
        7,
        53,
        7
      ],
      [
        39,
        28,
        53,
        28
      ],
      [
        33,
        42,
        59,
        42
      ],
      [
        33,
        55,
        59,
        55
      ],
      [
        73,
        34,
        79,
        34
      ],
      [
        73,
        56,
        79,
        56
      ]
    ],
    "fixtures": [
      [
        12,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        20,
        19,
        "provision-display",
        "pack5:087"
      ],
      [
        13,
        31,
        "packing-bench",
        "pack4:058"
      ],
      [
        43,
        14,
        "butcher-workbench",
        "pack4:059"
      ],
      [
        50,
        19,
        "provision-display",
        "pack5:087"
      ],
      [
        37,
        48,
        "cold-stock",
        "pack4:057"
      ],
      [
        55,
        48,
        "cold-stock",
        "pack4:057"
      ],
      [
        76,
        39,
        "stock-crate",
        "pack4:057"
      ],
      [
        76,
        51,
        "worktable",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        16,
        14,
        "unlit-lantern"
      ],
      [
        17,
        32,
        "unlit-lantern"
      ],
      [
        46,
        20,
        "unlit-lantern"
      ],
      [
        46,
        49,
        "unlit-lantern"
      ],
      [
        76,
        46,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Public highpass counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "x1": 24,
          "z0": 11,
          "z1": 25
        },
        "target": [
          15,
          19
        ]
      },
      {
        "name": "Private packing gallery",
        "uses": [
          "packing"
        ],
        "bounds": {
          "x0": 6,
          "x1": 24,
          "z0": 27,
          "z1": 36
        },
        "target": [
          16,
          31
        ]
      },
      {
        "name": "Central cutting workshop",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 38,
          "x1": 54,
          "z0": 6,
          "z1": 29
        },
        "target": [
          46,
          16
        ]
      },
      {
        "name": "Deep sheltered reserve",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 32,
          "x1": 60,
          "z0": 41,
          "z1": 56
        },
        "target": [
          46,
          47
        ]
      },
      {
        "name": "Far dispatch wing",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 72,
          "x1": 80,
          "z0": 33,
          "z1": 57
        },
        "target": [
          76,
          48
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
        "packing",
        "south screen"
      ],
      [
        "sales-floor",
        "butcher-workspace",
        "east neck"
      ],
      [
        "butcher-workspace",
        "cold-storage",
        "south neck"
      ],
      [
        "cold-storage",
        "dispatch",
        "east neck"
      ]
    ],
    "signature": "Deep highpass provision depot with a staggered preparation hall, wide enclosed cold reserve and long eastern dispatch wing.",
    "windows": [
      [
        5,
        21
      ],
      [
        5,
        27
      ],
      [
        5,
        33
      ],
      [
        9,
        10
      ],
      [
        9,
        37
      ],
      [
        15,
        10
      ],
      [
        15,
        37
      ],
      [
        21,
        10
      ],
      [
        21,
        37
      ],
      [
        25,
        15
      ],
      [
        25,
        27
      ],
      [
        25,
        33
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
        30
      ],
      [
        45,
        5
      ],
      [
        51,
        5
      ],
      [
        51,
        30
      ],
      [
        55,
        9
      ],
      [
        55,
        15
      ],
      [
        55,
        21
      ],
      [
        55,
        27
      ],
      [
        44,
        33
      ],
      [
        44,
        39
      ],
      [
        50,
        33
      ],
      [
        50,
        39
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
        33,
        40
      ],
      [
        33,
        57
      ],
      [
        39,
        40
      ],
      [
        39,
        57
      ],
      [
        45,
        57
      ],
      [
        51,
        40
      ],
      [
        51,
        57
      ],
      [
        57,
        40
      ],
      [
        57,
        57
      ],
      [
        61,
        45
      ],
      [
        63,
        46
      ],
      [
        63,
        52
      ],
      [
        69,
        46
      ],
      [
        69,
        52
      ],
      [
        71,
        33
      ],
      [
        71,
        39
      ],
      [
        71,
        45
      ],
      [
        71,
        57
      ],
      [
        75,
        32
      ],
      [
        75,
        58
      ],
      [
        81,
        33
      ],
      [
        81,
        39
      ],
      [
        81,
        45
      ],
      [
        81,
        51
      ],
      [
        81,
        57
      ]
    ]
  },
  {
    "category": "general-store",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Mapleford Three-Branch Trading Hall",
    "extents": {
      "x": 92,
      "y": 10,
      "z": 68
    },
    "parts": [
      [
        31,
        24,
        56,
        42
      ],
      [
        8,
        6,
        28,
        29
      ],
      [
        29,
        24,
        30,
        29
      ],
      [
        57,
        29,
        66,
        35
      ],
      [
        67,
        15,
        84,
        42
      ],
      [
        39,
        43,
        46,
        51
      ],
      [
        24,
        52,
        62,
        62
      ]
    ],
    "partitions": [
      [
        "x",
        28,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "x",
        31,
        24,
        29,
        [
          26,
          27
        ]
      ],
      [
        "x",
        56,
        29,
        35,
        [
          31,
          32
        ]
      ],
      [
        "x",
        67,
        29,
        35,
        [
          31,
          32
        ]
      ],
      [
        "z",
        42,
        39,
        46,
        [
          42,
          43
        ]
      ],
      [
        "z",
        52,
        39,
        46,
        [
          42,
          43
        ]
      ],
      [
        "x",
        44,
        25,
        41,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        35,
        24
      ],
      [
        36,
        24
      ]
    ],
    "posts": [
      [
        35,
        29
      ],
      [
        39,
        38
      ],
      [
        50,
        28
      ],
      [
        52,
        38
      ],
      [
        12,
        10
      ],
      [
        24,
        10
      ],
      [
        12,
        25
      ],
      [
        24,
        25
      ],
      [
        71,
        19
      ],
      [
        80,
        19
      ],
      [
        71,
        38
      ],
      [
        80,
        38
      ],
      [
        28,
        56
      ],
      [
        39,
        56
      ],
      [
        50,
        56
      ],
      [
        58,
        56
      ]
    ],
    "ridge": [
      [
        33,
        26,
        54,
        26
      ],
      [
        33,
        40,
        54,
        40
      ],
      [
        10,
        8,
        26,
        8
      ],
      [
        10,
        27,
        26,
        27
      ],
      [
        69,
        17,
        82,
        17
      ],
      [
        69,
        40,
        82,
        40
      ],
      [
        26,
        54,
        60,
        54
      ],
      [
        26,
        60,
        60,
        60
      ]
    ],
    "fixtures": [
      [
        36,
        31,
        "service-counter",
        "pack5:086"
      ],
      [
        40,
        36,
        "display-shelves",
        "pack5:087"
      ],
      [
        49,
        32,
        "display-shelves",
        "pack5:087"
      ],
      [
        15,
        14,
        "display-shelves",
        "pack5:087"
      ],
      [
        19,
        23,
        "public-bench",
        "pack4:058"
      ],
      [
        74,
        25,
        "display-shelves",
        "pack5:087"
      ],
      [
        78,
        34,
        "worktable",
        "pack4:059"
      ],
      [
        33,
        58,
        "stock-crate",
        "pack4:057"
      ],
      [
        55,
        58,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        38,
        28,
        "unlit-lantern"
      ],
      [
        48,
        36,
        "unlit-lantern"
      ],
      [
        18,
        17,
        "unlit-lantern"
      ],
      [
        76,
        29,
        "unlit-lantern"
      ],
      [
        45,
        58,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West public counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 32,
          "x1": 43,
          "z0": 25,
          "z1": 41
        },
        "target": [
          38,
          33
        ]
      },
      {
        "name": "Central east sales gallery",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 45,
          "x1": 55,
          "z0": 25,
          "z1": 41
        },
        "target": [
          50,
          33
        ]
      },
      {
        "name": "Northwest seasonal goods",
        "uses": [
          "seasonal-display"
        ],
        "bounds": {
          "x0": 9,
          "x1": 27,
          "z0": 7,
          "z1": 28
        },
        "target": [
          18,
          19
        ]
      },
      {
        "name": "East household goods",
        "uses": [
          "household-display"
        ],
        "bounds": {
          "x0": 68,
          "x1": 83,
          "z0": 16,
          "z1": 41
        },
        "target": [
          76,
          30
        ]
      },
      {
        "name": "Long south inventory hall",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 25,
          "x1": 61,
          "z0": 53,
          "z1": 61
        },
        "target": [
          45,
          57
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired entrance"
      ],
      [
        "sales-floor",
        "display-shelves",
        "interior screen"
      ],
      [
        "sales-floor",
        "seasonal-display",
        "west narrow neck"
      ],
      [
        "display-shelves",
        "household-display",
        "east neck"
      ],
      [
        "display-shelves",
        "storage",
        "south neck"
      ]
    ],
    "signature": "Three unequal merchant branches join a divided central exchange, with a long perpendicular inventory gallery and open exterior corners.",
    "windows": [
      [
        31,
        33
      ],
      [
        31,
        39
      ],
      [
        33,
        42
      ],
      [
        39,
        24
      ],
      [
        45,
        24
      ],
      [
        51,
        24
      ],
      [
        51,
        42
      ],
      [
        56,
        27
      ],
      [
        56,
        39
      ],
      [
        8,
        9
      ],
      [
        8,
        15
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
        9,
        6
      ],
      [
        9,
        29
      ],
      [
        15,
        6
      ],
      [
        15,
        29
      ],
      [
        21,
        6
      ],
      [
        21,
        29
      ],
      [
        27,
        6
      ],
      [
        27,
        29
      ],
      [
        28,
        9
      ],
      [
        28,
        15
      ],
      [
        28,
        21
      ],
      [
        57,
        29
      ],
      [
        57,
        35
      ],
      [
        63,
        29
      ],
      [
        63,
        35
      ],
      [
        67,
        21
      ],
      [
        67,
        27
      ],
      [
        67,
        39
      ],
      [
        69,
        15
      ],
      [
        69,
        42
      ],
      [
        75,
        15
      ],
      [
        75,
        42
      ],
      [
        81,
        15
      ],
      [
        81,
        42
      ],
      [
        84,
        21
      ],
      [
        84,
        27
      ],
      [
        84,
        33
      ],
      [
        84,
        39
      ],
      [
        39,
        45
      ],
      [
        39,
        51
      ],
      [
        46,
        45
      ],
      [
        46,
        51
      ],
      [
        24,
        57
      ],
      [
        27,
        52
      ],
      [
        27,
        62
      ],
      [
        33,
        52
      ],
      [
        33,
        62
      ],
      [
        39,
        62
      ],
      [
        45,
        62
      ],
      [
        51,
        52
      ],
      [
        51,
        62
      ],
      [
        57,
        52
      ],
      [
        57,
        62
      ],
      [
        62,
        57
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





export function getBuilderASession22(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
