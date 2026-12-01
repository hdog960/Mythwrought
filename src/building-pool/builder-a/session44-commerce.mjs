import {repairRoof} from './session09-roof-repairs.mjs';
// S44 isolated original coordinate plans.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "mountain",
    "size": "medium",
    "variation": 4,
    "title": "Quartzfern Stepped Lantern Gallery",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        8,
        8,
        25,
        32
      ],
      [
        26,
        19,
        48,
        32
      ],
      [
        49,
        10,
        62,
        41
      ],
      [
        32,
        33,
        48,
        55
      ],
      [
        11,
        44,
        31,
        55
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        19,
        32,
        [
          24,
          25
        ]
      ],
      [
        "x",
        48,
        19,
        32,
        [
          24,
          25
        ]
      ],
      [
        "z",
        32,
        32,
        48,
        [
          37,
          38
        ]
      ],
      [
        "x",
        32,
        44,
        55,
        [
          48,
          49
        ]
      ]
    ],
    "entry": [
      [
        15,
        8
      ],
      [
        16,
        8
      ]
    ],
    "posts": [
      [
        13,
        14
      ],
      [
        20,
        14
      ],
      [
        13,
        25
      ],
      [
        20,
        27
      ],
      [
        31,
        23
      ],
      [
        42,
        27
      ],
      [
        54,
        15
      ],
      [
        58,
        25
      ],
      [
        54,
        36
      ],
      [
        37,
        39
      ],
      [
        43,
        49
      ],
      [
        16,
        49
      ],
      [
        26,
        51
      ]
    ],
    "ridge": [
      [
        10,
        10,
        23,
        10
      ],
      [
        10,
        12,
        10,
        30
      ],
      [
        28,
        21,
        46,
        21
      ],
      [
        51,
        12,
        60,
        12
      ],
      [
        60,
        14,
        60,
        39
      ],
      [
        34,
        35,
        34,
        53
      ],
      [
        13,
        46,
        29,
        46
      ],
      [
        13,
        53,
        29,
        53
      ]
    ],
    "fixtures": [
      [
        17,
        18,
        "service-counter",
        "pack5:086"
      ],
      [
        32,
        26,
        "arcane-display",
        "pack5:087"
      ],
      [
        55,
        21,
        "arcane-display",
        "pack5:087"
      ],
      [
        40,
        43,
        "arcane-display",
        "pack5:087"
      ],
      [
        22,
        49,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        10,
        19,
        "unlit-lantern"
      ],
      [
        23,
        13,
        "unlit-lantern"
      ],
      [
        46,
        30,
        "unlit-lantern"
      ],
      [
        60,
        34,
        "unlit-lantern"
      ],
      [
        34,
        46,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Tall entry gallery",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 9,
          "z0": 9,
          "x1": 24,
          "z1": 31
        },
        "target": [
          16,
          22
        ]
      },
      {
        "name": "Cross display bridge",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 26,
          "z0": 20,
          "x1": 47,
          "z1": 31
        },
        "target": [
          37,
          27
        ]
      },
      {
        "name": "East crystal salon",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 50,
          "z0": 11,
          "x1": 61,
          "z1": 40
        },
        "target": [
          56,
          32
        ]
      },
      {
        "name": "Descending lantern wing",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 33,
          "z0": 33,
          "x1": 47,
          "z1": 54
        },
        "target": [
          40,
          50
        ]
      },
      {
        "name": "West reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 12,
          "z0": 45,
          "x1": 30,
          "z1": 54
        },
        "target": [
          19,
          51
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north entrance"
      ],
      [
        "sales-floor",
        "arcane-display",
        "cross bridge"
      ],
      [
        "arcane-display",
        "storage",
        "west return"
      ]
    ],
    "signature": "Mountain curio gallery with transverse bridge, offset crystal salon and lower lantern wing returning west.",
    "windows": [
      [
        8,
        12
      ],
      [
        8,
        17
      ],
      [
        8,
        22
      ],
      [
        8,
        27
      ],
      [
        12,
        8
      ],
      [
        13,
        32
      ],
      [
        17,
        8
      ],
      [
        18,
        32
      ],
      [
        22,
        8
      ],
      [
        23,
        32
      ],
      [
        25,
        10
      ],
      [
        25,
        15
      ],
      [
        26,
        19
      ],
      [
        28,
        32
      ],
      [
        31,
        19
      ],
      [
        36,
        19
      ],
      [
        41,
        19
      ],
      [
        46,
        19
      ],
      [
        49,
        11
      ],
      [
        49,
        16
      ],
      [
        49,
        41
      ],
      [
        50,
        10
      ],
      [
        54,
        41
      ],
      [
        55,
        10
      ],
      [
        59,
        41
      ],
      [
        60,
        10
      ],
      [
        62,
        13
      ],
      [
        62,
        18
      ],
      [
        62,
        23
      ],
      [
        62,
        28
      ],
      [
        62,
        33
      ],
      [
        62,
        38
      ],
      [
        32,
        33
      ],
      [
        32,
        38
      ],
      [
        32,
        43
      ],
      [
        35,
        55
      ],
      [
        40,
        55
      ],
      [
        45,
        55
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
        48,
        52
      ],
      [
        11,
        49
      ],
      [
        11,
        54
      ],
      [
        15,
        55
      ],
      [
        16,
        44
      ],
      [
        20,
        55
      ],
      [
        21,
        44
      ],
      [
        25,
        55
      ],
      [
        26,
        44
      ],
      [
        30,
        55
      ],
      [
        31,
        44
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "desert",
    "size": "large",
    "variation": 2,
    "title": "Saffronwell Double-Spine Apothecary",
    "extents": {
      "x": 96,
      "y": 10,
      "z": 84
    },
    "parts": [
      [
        10,
        8,
        33,
        33
      ],
      [
        34,
        18,
        61,
        33
      ],
      [
        62,
        7,
        84,
        38
      ],
      [
        10,
        34,
        33,
        62
      ],
      [
        34,
        48,
        63,
        62
      ],
      [
        64,
        39,
        84,
        70
      ],
      [
        35,
        63,
        54,
        74
      ]
    ],
    "partitions": [
      [
        "x",
        33,
        18,
        33,
        [
          24,
          25
        ]
      ],
      [
        "x",
        61,
        18,
        33,
        [
          24,
          25
        ]
      ],
      [
        "z",
        33,
        10,
        33,
        [
          20,
          21
        ]
      ],
      [
        "x",
        33,
        48,
        62,
        [
          54,
          55
        ]
      ],
      [
        "x",
        63,
        48,
        62,
        [
          54,
          55
        ]
      ],
      [
        "z",
        38,
        64,
        84,
        [
          73,
          74
        ]
      ],
      [
        "z",
        62,
        35,
        54,
        [
          43,
          44
        ]
      ]
    ],
    "entry": [
      [
        20,
        8
      ],
      [
        21,
        8
      ]
    ],
    "posts": [
      [
        15,
        13
      ],
      [
        28,
        14
      ],
      [
        16,
        23
      ],
      [
        28,
        28
      ],
      [
        40,
        22
      ],
      [
        54,
        27
      ],
      [
        67,
        12
      ],
      [
        79,
        15
      ],
      [
        70,
        25
      ],
      [
        79,
        33
      ],
      [
        15,
        40
      ],
      [
        27,
        42
      ],
      [
        17,
        53
      ],
      [
        28,
        57
      ],
      [
        39,
        53
      ],
      [
        49,
        57
      ],
      [
        59,
        54
      ],
      [
        69,
        45
      ],
      [
        79,
        48
      ],
      [
        70,
        60
      ],
      [
        79,
        65
      ],
      [
        39,
        68
      ],
      [
        50,
        69
      ]
    ],
    "ridge": [
      [
        12,
        10,
        31,
        10
      ],
      [
        12,
        12,
        12,
        31
      ],
      [
        36,
        20,
        59,
        20
      ],
      [
        64,
        9,
        82,
        9
      ],
      [
        82,
        11,
        82,
        36
      ],
      [
        12,
        36,
        12,
        60
      ],
      [
        15,
        60,
        31,
        60
      ],
      [
        36,
        50,
        61,
        50
      ],
      [
        66,
        41,
        82,
        41
      ],
      [
        82,
        43,
        82,
        68
      ],
      [
        37,
        65,
        52,
        65
      ],
      [
        37,
        72,
        52,
        72
      ]
    ],
    "fixtures": [
      [
        19,
        17,
        "service-counter",
        "pack5:086"
      ],
      [
        45,
        25,
        "vial-display",
        "pack5:087"
      ],
      [
        72,
        18,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        23,
        46,
        "preparation-table",
        "pack4:059"
      ],
      [
        48,
        54,
        "stock-crate",
        "pack4:057"
      ],
      [
        74,
        55,
        "preparation-table",
        "pack4:059"
      ],
      [
        44,
        68,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        20,
        "unlit-lantern"
      ],
      [
        31,
        11,
        "unlit-lantern"
      ],
      [
        59,
        30,
        "unlit-lantern"
      ],
      [
        82,
        28,
        "unlit-lantern"
      ],
      [
        12,
        48,
        "unlit-lantern"
      ],
      [
        61,
        59,
        "unlit-lantern"
      ],
      [
        82,
        61,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Entry medicine hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 11,
          "z0": 9,
          "x1": 32,
          "z1": 32
        },
        "target": [
          23,
          20
        ]
      },
      {
        "name": "Upper sales bridge",
        "uses": [
          "sales-floor"
        ],
        "bounds": {
          "x0": 34,
          "z0": 19,
          "x1": 60,
          "z1": 32
        },
        "target": [
          49,
          25
        ]
      },
      {
        "name": "East alchemy hall",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 63,
          "z0": 8,
          "x1": 83,
          "z1": 37
        },
        "target": [
          74,
          24
        ]
      },
      {
        "name": "West preparation spine",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 11,
          "z0": 34,
          "x1": 32,
          "z1": 61
        },
        "target": [
          21,
          50
        ]
      },
      {
        "name": "Lower stock bridge",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 34,
          "z0": 49,
          "x1": 62,
          "z1": 61
        },
        "target": [
          52,
          56
        ]
      },
      {
        "name": "East bottling spine",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 65,
          "z0": 39,
          "x1": 83,
          "z1": 69
        },
        "target": [
          76,
          59
        ]
      },
      {
        "name": "South reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 36,
          "z0": 63,
          "x1": 53,
          "z1": 73
        },
        "target": [
          46,
          70
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north entrance"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "upper cross bridge and west spine"
      ],
      [
        "alchemy-workspace",
        "storage",
        "lower bridge and south reserve"
      ]
    ],
    "signature": "Desert apothecary with two preparation spines enclosing an open courtyard, two cross bridges and projecting south reserve.",
    "windows": [
      [
        10,
        10
      ],
      [
        10,
        15
      ],
      [
        10,
        20
      ],
      [
        10,
        25
      ],
      [
        10,
        30
      ],
      [
        12,
        8
      ],
      [
        17,
        8
      ],
      [
        22,
        8
      ],
      [
        27,
        8
      ],
      [
        32,
        8
      ],
      [
        33,
        12
      ],
      [
        33,
        17
      ],
      [
        37,
        18
      ],
      [
        37,
        33
      ],
      [
        42,
        18
      ],
      [
        42,
        33
      ],
      [
        47,
        18
      ],
      [
        47,
        33
      ],
      [
        52,
        18
      ],
      [
        52,
        33
      ],
      [
        57,
        18
      ],
      [
        57,
        33
      ],
      [
        62,
        8
      ],
      [
        62,
        13
      ],
      [
        63,
        7
      ],
      [
        68,
        7
      ],
      [
        73,
        7
      ],
      [
        78,
        7
      ],
      [
        83,
        7
      ],
      [
        84,
        11
      ],
      [
        84,
        16
      ],
      [
        84,
        21
      ],
      [
        84,
        26
      ],
      [
        84,
        31
      ],
      [
        84,
        36
      ],
      [
        10,
        35
      ],
      [
        10,
        40
      ],
      [
        10,
        45
      ],
      [
        10,
        50
      ],
      [
        10,
        55
      ],
      [
        10,
        60
      ],
      [
        13,
        62
      ],
      [
        18,
        62
      ],
      [
        23,
        62
      ],
      [
        28,
        62
      ],
      [
        33,
        37
      ],
      [
        33,
        42
      ],
      [
        33,
        47
      ],
      [
        33,
        62
      ],
      [
        37,
        48
      ],
      [
        42,
        48
      ],
      [
        47,
        48
      ],
      [
        52,
        48
      ],
      [
        57,
        48
      ],
      [
        58,
        62
      ],
      [
        62,
        48
      ],
      [
        63,
        62
      ],
      [
        64,
        41
      ],
      [
        64,
        46
      ],
      [
        64,
        66
      ],
      [
        65,
        70
      ],
      [
        70,
        70
      ],
      [
        75,
        70
      ],
      [
        80,
        70
      ],
      [
        84,
        41
      ],
      [
        84,
        46
      ],
      [
        84,
        51
      ],
      [
        84,
        56
      ],
      [
        84,
        61
      ],
      [
        84,
        66
      ],
      [
        35,
        65
      ],
      [
        35,
        70
      ],
      [
        36,
        74
      ],
      [
        41,
        74
      ],
      [
        46,
        74
      ],
      [
        51,
        74
      ],
      [
        54,
        66
      ],
      [
        54,
        71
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
export function getBuilderASession44(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
