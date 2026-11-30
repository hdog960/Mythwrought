import {repairRoof} from './session09-roof-repairs.mjs';
// S20 original commercial architecture. Isolated candidate only.
const SPECS=[
  {
    "category": "tailor",
    "biome": "mountain",
    "size": "large",
    "variation": 3,
    "title": "Cragspindle Switchback Cloth Hall",
    "extents": {
      "x": 84,
      "y": 10,
      "z": 64
    },
    "parts": [
      [
        5,
        5,
        23,
        24
      ],
      [
        24,
        13,
        33,
        19
      ],
      [
        34,
        7,
        54,
        27
      ],
      [
        42,
        28,
        48,
        37
      ],
      [
        28,
        38,
        48,
        55
      ],
      [
        49,
        44,
        61,
        50
      ],
      [
        62,
        33,
        77,
        56
      ]
    ],
    "partitions": [
      [
        "x",
        23,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "x",
        34,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "z",
        27,
        42,
        48,
        [
          44,
          45
        ]
      ],
      [
        "z",
        38,
        42,
        48,
        [
          44,
          45
        ]
      ],
      [
        "x",
        48,
        44,
        50,
        [
          46,
          47
        ]
      ],
      [
        "x",
        62,
        44,
        50,
        [
          46,
          47
        ]
      ],
      [
        "z",
        17,
        6,
        22,
        [
          11,
          12
        ]
      ]
    ],
    "entry": [
      [
        5,
        10
      ],
      [
        5,
        11
      ]
    ],
    "posts": [
      [
        9,
        9
      ],
      [
        19,
        9
      ],
      [
        9,
        21
      ],
      [
        19,
        21
      ],
      [
        38,
        11
      ],
      [
        49,
        11
      ],
      [
        38,
        22
      ],
      [
        49,
        22
      ],
      [
        32,
        42
      ],
      [
        44,
        42
      ],
      [
        32,
        51
      ],
      [
        44,
        51
      ],
      [
        66,
        37
      ],
      [
        73,
        37
      ],
      [
        66,
        52
      ],
      [
        73,
        52
      ]
    ],
    "ridge": [
      [
        7,
        7,
        21,
        7
      ],
      [
        7,
        22,
        21,
        22
      ],
      [
        36,
        9,
        52,
        9
      ],
      [
        36,
        25,
        52,
        25
      ],
      [
        30,
        40,
        46,
        40
      ],
      [
        30,
        53,
        46,
        53
      ],
      [
        64,
        35,
        75,
        35
      ],
      [
        64,
        54,
        75,
        54
      ]
    ],
    "fixtures": [
      [
        9,
        12,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        13,
        "garment-display",
        "pack5:087"
      ],
      [
        12,
        21,
        "fitting-bench",
        "pack4:058"
      ],
      [
        39,
        15,
        "garment-display",
        "pack5:087"
      ],
      [
        48,
        18,
        "worktable",
        "pack4:059"
      ],
      [
        35,
        46,
        "cutting-table",
        "pack4:059"
      ],
      [
        42,
        49,
        "garment-display",
        "pack5:087"
      ],
      [
        69,
        40,
        "stock-crate",
        "pack4:057"
      ],
      [
        71,
        50,
        "garment-display",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        14,
        13,
        "unlit-lantern"
      ],
      [
        16,
        20,
        "unlit-lantern"
      ],
      [
        45,
        20,
        "unlit-lantern"
      ],
      [
        39,
        47,
        "unlit-lantern"
      ],
      [
        69,
        48,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "High pass sales gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 6,
          "x1": 22,
          "z0": 6,
          "z1": 16
        },
        "target": [
          14,
          12
        ]
      },
      {
        "name": "Private fitting alcove",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 6,
          "x1": 22,
          "z0": 18,
          "z1": 23
        },
        "target": [
          15,
          21
        ]
      },
      {
        "name": "Upper weaving gallery",
        "uses": [
          "weaving",
          "garment-display"
        ],
        "bounds": {
          "x0": 35,
          "x1": 53,
          "z0": 8,
          "z1": 26
        },
        "target": [
          44,
          17
        ]
      },
      {
        "name": "Lower cutting hall",
        "uses": [
          "cutting"
        ],
        "bounds": {
          "x0": 29,
          "x1": 47,
          "z0": 39,
          "z1": 54
        },
        "target": [
          38,
          44
        ]
      },
      {
        "name": "Far stock and finishing wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 63,
          "x1": 76,
          "z0": 34,
          "z1": 55
        },
        "target": [
          70,
          46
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
        "fitting-area",
        "south screen"
      ],
      [
        "sales-floor",
        "weaving",
        "east narrow neck"
      ],
      [
        "weaving",
        "cutting",
        "descending southward plan neck"
      ],
      [
        "cutting",
        "storage",
        "east finishing neck"
      ]
    ],
    "signature": "Long staggered mountain cloth hall with a switchback silhouette, two offset work galleries, narrow covered necks and a far finishing wing.",
    "windows": [
      [
        5,
        7
      ],
      [
        5,
        17
      ],
      [
        5,
        22
      ],
      [
        7,
        5
      ],
      [
        7,
        24
      ],
      [
        12,
        5
      ],
      [
        12,
        24
      ],
      [
        17,
        5
      ],
      [
        17,
        24
      ],
      [
        22,
        5
      ],
      [
        22,
        24
      ],
      [
        23,
        7
      ],
      [
        23,
        12
      ],
      [
        23,
        22
      ],
      [
        27,
        13
      ],
      [
        27,
        19
      ],
      [
        32,
        13
      ],
      [
        32,
        19
      ],
      [
        34,
        12
      ],
      [
        34,
        22
      ],
      [
        37,
        7
      ],
      [
        37,
        27
      ],
      [
        42,
        7
      ],
      [
        47,
        7
      ],
      [
        52,
        7
      ],
      [
        52,
        27
      ],
      [
        54,
        12
      ],
      [
        54,
        17
      ],
      [
        54,
        22
      ],
      [
        42,
        32
      ],
      [
        42,
        37
      ],
      [
        48,
        32
      ],
      [
        48,
        37
      ],
      [
        28,
        42
      ],
      [
        28,
        47
      ],
      [
        28,
        52
      ],
      [
        32,
        38
      ],
      [
        32,
        55
      ],
      [
        37,
        38
      ],
      [
        37,
        55
      ],
      [
        42,
        55
      ],
      [
        47,
        55
      ],
      [
        48,
        42
      ],
      [
        48,
        52
      ],
      [
        52,
        44
      ],
      [
        52,
        50
      ],
      [
        57,
        44
      ],
      [
        57,
        50
      ],
      [
        62,
        37
      ],
      [
        62,
        42
      ],
      [
        62,
        52
      ],
      [
        67,
        33
      ],
      [
        67,
        56
      ],
      [
        72,
        33
      ],
      [
        72,
        56
      ],
      [
        77,
        37
      ],
      [
        77,
        42
      ],
      [
        77,
        47
      ],
      [
        77,
        52
      ]
    ]
  },
  {
    "category": "butcher",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Briarbrook Three-Court Provision Hall",
    "extents": {
      "x": 80,
      "y": 10,
      "z": 70
    },
    "parts": [
      [
        24,
        6,
        53,
        23
      ],
      [
        4,
        13,
        17,
        36
      ],
      [
        18,
        17,
        23,
        23
      ],
      [
        54,
        13,
        75,
        30
      ],
      [
        31,
        24,
        38,
        35
      ],
      [
        23,
        36,
        48,
        52
      ],
      [
        29,
        53,
        36,
        59
      ],
      [
        15,
        60,
        50,
        66
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        17,
        23,
        [
          19,
          20
        ]
      ],
      [
        "x",
        17,
        17,
        23,
        [
          19,
          20
        ]
      ],
      [
        "x",
        53,
        13,
        23,
        [
          17,
          18
        ]
      ],
      [
        "x",
        54,
        13,
        23,
        [
          17,
          18
        ]
      ],
      [
        "z",
        23,
        31,
        38,
        [
          33,
          34
        ]
      ],
      [
        "z",
        36,
        31,
        38,
        [
          33,
          34
        ]
      ],
      [
        "z",
        52,
        29,
        36,
        [
          32,
          33
        ]
      ],
      [
        "z",
        60,
        29,
        36,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        37,
        6
      ],
      [
        38,
        6
      ]
    ],
    "posts": [
      [
        28,
        10
      ],
      [
        43,
        10
      ],
      [
        49,
        19
      ],
      [
        28,
        19
      ],
      [
        8,
        17
      ],
      [
        13,
        31
      ],
      [
        8,
        31
      ],
      [
        58,
        17
      ],
      [
        70,
        17
      ],
      [
        58,
        26
      ],
      [
        70,
        26
      ],
      [
        27,
        40
      ],
      [
        44,
        40
      ],
      [
        27,
        48
      ],
      [
        44,
        48
      ],
      [
        20,
        63
      ],
      [
        42,
        63
      ]
    ],
    "ridge": [
      [
        26,
        8,
        51,
        8
      ],
      [
        26,
        21,
        51,
        21
      ],
      [
        6,
        15,
        15,
        15
      ],
      [
        6,
        34,
        15,
        34
      ],
      [
        56,
        15,
        73,
        15
      ],
      [
        56,
        28,
        73,
        28
      ],
      [
        25,
        38,
        46,
        38
      ],
      [
        25,
        50,
        46,
        50
      ],
      [
        17,
        62,
        48,
        62
      ]
    ],
    "fixtures": [
      [
        32,
        11,
        "service-counter",
        "pack5:086"
      ],
      [
        45,
        15,
        "provision-display",
        "pack5:087"
      ],
      [
        9,
        23,
        "butcher-workbench",
        "pack4:059"
      ],
      [
        12,
        28,
        "stock-crate",
        "pack4:057"
      ],
      [
        61,
        20,
        "provision-display",
        "pack5:087"
      ],
      [
        68,
        25,
        "worktable",
        "pack4:059"
      ],
      [
        29,
        44,
        "cold-stock",
        "pack4:057"
      ],
      [
        40,
        44,
        "cold-stock",
        "pack4:057"
      ],
      [
        24,
        64,
        "stock-crate",
        "pack4:057"
      ],
      [
        39,
        64,
        "worktable",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        39,
        13,
        "unlit-lantern"
      ],
      [
        10,
        26,
        "unlit-lantern"
      ],
      [
        65,
        22,
        "unlit-lantern"
      ],
      [
        35,
        46,
        "unlit-lantern"
      ],
      [
        35,
        64,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North public provision exchange",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 25,
          "x1": 52,
          "z0": 7,
          "z1": 22
        },
        "target": [
          39,
          16
        ]
      },
      {
        "name": "West cutting workshop",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 5,
          "x1": 16,
          "z0": 14,
          "z1": 35
        },
        "target": [
          10,
          21
        ]
      },
      {
        "name": "East display and packing hall",
        "uses": [
          "packing",
          "provision-display"
        ],
        "bounds": {
          "x0": 55,
          "x1": 74,
          "z0": 14,
          "z1": 29
        },
        "target": [
          65,
          19
        ]
      },
      {
        "name": "Deep enclosed cold stock room",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 24,
          "x1": 47,
          "z0": 37,
          "z1": 51
        },
        "target": [
          35,
          43
        ]
      },
      {
        "name": "South long dispatch gallery",
        "uses": [
          "dispatch"
        ],
        "bounds": {
          "x0": 16,
          "x1": 49,
          "z0": 61,
          "z1": 65
        },
        "target": [
          32,
          64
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
        "butcher-workspace",
        "west neck"
      ],
      [
        "sales-floor",
        "packing",
        "east screen"
      ],
      [
        "sales-floor",
        "cold-storage",
        "south neck"
      ],
      [
        "cold-storage",
        "dispatch",
        "rear narrow neck"
      ]
    ],
    "signature": "Three exterior open courts around a north cross-hall, long perpendicular cold reserve and exceptionally narrow south dispatch wing.",
    "windows": [
      [
        24,
        7
      ],
      [
        24,
        12
      ],
      [
        27,
        6
      ],
      [
        27,
        23
      ],
      [
        32,
        6
      ],
      [
        42,
        6
      ],
      [
        42,
        23
      ],
      [
        47,
        6
      ],
      [
        47,
        23
      ],
      [
        52,
        6
      ],
      [
        52,
        23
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
        4,
        17
      ],
      [
        4,
        22
      ],
      [
        4,
        27
      ],
      [
        4,
        32
      ],
      [
        7,
        13
      ],
      [
        7,
        36
      ],
      [
        12,
        13
      ],
      [
        12,
        36
      ],
      [
        17,
        27
      ],
      [
        17,
        32
      ],
      [
        22,
        17
      ],
      [
        22,
        23
      ],
      [
        54,
        27
      ],
      [
        57,
        13
      ],
      [
        57,
        30
      ],
      [
        62,
        13
      ],
      [
        62,
        30
      ],
      [
        67,
        13
      ],
      [
        67,
        30
      ],
      [
        72,
        13
      ],
      [
        72,
        30
      ],
      [
        75,
        17
      ],
      [
        75,
        22
      ],
      [
        75,
        27
      ],
      [
        31,
        27
      ],
      [
        31,
        32
      ],
      [
        38,
        27
      ],
      [
        38,
        32
      ],
      [
        23,
        37
      ],
      [
        23,
        42
      ],
      [
        23,
        47
      ],
      [
        27,
        36
      ],
      [
        27,
        52
      ],
      [
        37,
        52
      ],
      [
        42,
        36
      ],
      [
        42,
        52
      ],
      [
        47,
        36
      ],
      [
        47,
        52
      ],
      [
        48,
        37
      ],
      [
        48,
        42
      ],
      [
        48,
        47
      ],
      [
        29,
        57
      ],
      [
        36,
        57
      ],
      [
        15,
        62
      ],
      [
        17,
        60
      ],
      [
        17,
        66
      ],
      [
        22,
        60
      ],
      [
        22,
        66
      ],
      [
        27,
        60
      ],
      [
        27,
        66
      ],
      [
        32,
        66
      ],
      [
        37,
        60
      ],
      [
        37,
        66
      ],
      [
        42,
        60
      ],
      [
        42,
        66
      ],
      [
        47,
        60
      ],
      [
        47,
        66
      ],
      [
        50,
        62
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





export function getBuilderASession20(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
