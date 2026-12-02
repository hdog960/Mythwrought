import {repairRoof} from './session09-roof-repairs.mjs';
// S43 isolated original coordinate plans.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "mountain",
    "size": "medium",
    "variation": 4,
    "title": "Pinecrest Three-Terrace Habitat Exchange",
    "extents": {
      "x": 70,
      "y": 10,
      "z": 66
    },
    "parts": [
      [
        7,
        8,
        32,
        24
      ],
      [
        19,
        25,
        32,
        47
      ],
      [
        33,
        33,
        57,
        52
      ],
      [
        40,
        15,
        57,
        32
      ],
      [
        58,
        38,
        64,
        47
      ]
    ],
    "partitions": [
      [
        "z",
        24,
        19,
        32,
        [
          25,
          26
        ]
      ],
      [
        "x",
        32,
        33,
        47,
        [
          39,
          40
        ]
      ],
      [
        "z",
        33,
        40,
        57,
        [
          48,
          49
        ]
      ],
      [
        "x",
        57,
        38,
        47,
        [
          42,
          43
        ]
      ]
    ],
    "entry": [
      [
        17,
        8
      ],
      [
        18,
        8
      ]
    ],
    "posts": [
      [
        12,
        13
      ],
      [
        27,
        14
      ],
      [
        12,
        20
      ],
      [
        24,
        20
      ],
      [
        24,
        30
      ],
      [
        24,
        43
      ],
      [
        37,
        38
      ],
      [
        48,
        39
      ],
      [
        53,
        47
      ],
      [
        43,
        20
      ],
      [
        52,
        25
      ],
      [
        60,
        41
      ]
    ],
    "ridge": [
      [
        9,
        10,
        30,
        10
      ],
      [
        9,
        22,
        16,
        22
      ],
      [
        21,
        27,
        21,
        45
      ],
      [
        35,
        35,
        55,
        35
      ],
      [
        42,
        17,
        55,
        17
      ],
      [
        42,
        19,
        42,
        30
      ],
      [
        35,
        50,
        55,
        50
      ]
    ],
    "fixtures": [
      [
        14,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        27,
        17,
        "display-shelves",
        "pack5:087"
      ],
      [
        27,
        34,
        "empty-animal-display",
        "pack4:057"
      ],
      [
        44,
        42,
        "empty-animal-display",
        "pack4:057"
      ],
      [
        47,
        24,
        "stock-crate",
        "pack4:057"
      ],
      [
        61,
        44,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        9,
        18,
        "unlit-lantern"
      ],
      [
        30,
        12,
        "unlit-lantern"
      ],
      [
        21,
        38,
        "unlit-lantern"
      ],
      [
        55,
        44,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Entry trade terrace",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 9,
          "x1": 31,
          "z1": 23
        },
        "target": [
          20,
          16
        ]
      },
      {
        "name": "Lower habitat gallery",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 20,
          "z0": 25,
          "x1": 31,
          "z1": 46
        },
        "target": [
          26,
          37
        ]
      },
      {
        "name": "Broad display court",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 34,
          "z0": 34,
          "x1": 56,
          "z1": 51
        },
        "target": [
          42,
          45
        ]
      },
      {
        "name": "Upper feed reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 41,
          "z0": 16,
          "x1": 56,
          "z1": 32
        },
        "target": [
          49,
          22
        ]
      },
      {
        "name": "Receiving alcove",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 58,
          "z0": 39,
          "x1": 63,
          "z1": 46
        },
        "target": [
          60,
          43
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
        "empty-animal-display",
        "south paired aperture"
      ],
      [
        "empty-animal-display",
        "storage",
        "upper return and receiving aperture"
      ]
    ],
    "signature": "Offset mountain habitat halls connected by a descending narrow display spine and an east receiving alcove, with independent upper feed reserve.",
    "windows": [
      [
        7,
        13
      ],
      [
        7,
        18
      ],
      [
        7,
        23
      ],
      [
        11,
        24
      ],
      [
        12,
        8
      ],
      [
        16,
        24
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
        13
      ],
      [
        32,
        18
      ],
      [
        32,
        23
      ],
      [
        19,
        26
      ],
      [
        19,
        31
      ],
      [
        19,
        36
      ],
      [
        19,
        41
      ],
      [
        19,
        46
      ],
      [
        23,
        47
      ],
      [
        28,
        47
      ],
      [
        32,
        28
      ],
      [
        37,
        33
      ],
      [
        38,
        52
      ],
      [
        43,
        52
      ],
      [
        48,
        52
      ],
      [
        53,
        52
      ],
      [
        57,
        33
      ],
      [
        57,
        48
      ],
      [
        40,
        20
      ],
      [
        40,
        25
      ],
      [
        40,
        30
      ],
      [
        45,
        15
      ],
      [
        50,
        15
      ],
      [
        55,
        15
      ],
      [
        57,
        18
      ],
      [
        57,
        23
      ],
      [
        57,
        28
      ],
      [
        58,
        47
      ],
      [
        62,
        38
      ],
      [
        63,
        47
      ],
      [
        64,
        41
      ],
      [
        64,
        46
      ]
    ]
  },
  {
    "category": "magic-shop",
    "biome": "temperate",
    "size": "large",
    "variation": 3,
    "title": "Hazelspire Crescent Curio Hall",
    "extents": {
      "x": 96,
      "y": 10,
      "z": 84
    },
    "parts": [
      [
        12,
        7,
        53,
        24
      ],
      [
        12,
        25,
        28,
        53
      ],
      [
        29,
        38,
        66,
        53
      ],
      [
        67,
        23,
        84,
        53
      ],
      [
        48,
        54,
        84,
        70
      ],
      [
        12,
        54,
        28,
        65
      ]
    ],
    "partitions": [
      [
        "z",
        24,
        12,
        28,
        [
          20,
          21
        ]
      ],
      [
        "x",
        28,
        38,
        53,
        [
          44,
          45
        ]
      ],
      [
        "x",
        66,
        38,
        53,
        [
          45,
          46
        ]
      ],
      [
        "z",
        53,
        48,
        65,
        [
          56,
          57
        ]
      ],
      [
        "z",
        53,
        13,
        27,
        [
          20,
          21
        ]
      ]
    ],
    "entry": [
      [
        35,
        7
      ],
      [
        36,
        7
      ]
    ],
    "posts": [
      [
        17,
        13
      ],
      [
        28,
        13
      ],
      [
        40,
        13
      ],
      [
        49,
        17
      ],
      [
        18,
        20
      ],
      [
        24,
        29
      ],
      [
        17,
        35
      ],
      [
        23,
        45
      ],
      [
        35,
        44
      ],
      [
        45,
        45
      ],
      [
        59,
        43
      ],
      [
        72,
        28
      ],
      [
        79,
        37
      ],
      [
        72,
        48
      ],
      [
        55,
        59
      ],
      [
        65,
        64
      ],
      [
        76,
        59
      ],
      [
        79,
        65
      ],
      [
        19,
        60
      ]
    ],
    "ridge": [
      [
        14,
        9,
        51,
        9
      ],
      [
        14,
        11,
        14,
        22
      ],
      [
        14,
        27,
        14,
        50
      ],
      [
        30,
        40,
        64,
        40
      ],
      [
        69,
        25,
        82,
        25
      ],
      [
        82,
        27,
        82,
        51
      ],
      [
        50,
        56,
        82,
        56
      ],
      [
        50,
        68,
        82,
        68
      ],
      [
        14,
        63,
        26,
        63
      ]
    ],
    "fixtures": [
      [
        24,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        45,
        17,
        "arcane-display",
        "pack5:087"
      ],
      [
        20,
        39,
        "arcane-display",
        "pack5:087"
      ],
      [
        39,
        47,
        "arcane-display",
        "pack5:087"
      ],
      [
        76,
        42,
        "arcane-display",
        "pack5:087"
      ],
      [
        60,
        61,
        "stock-crate",
        "pack4:057"
      ],
      [
        21,
        57,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        15,
        17,
        "unlit-lantern"
      ],
      [
        51,
        13,
        "unlit-lantern"
      ],
      [
        16,
        46,
        "unlit-lantern"
      ],
      [
        63,
        48,
        "unlit-lantern"
      ],
      [
        81,
        45,
        "unlit-lantern"
      ],
      [
        82,
        62,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Crescent entry salon",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 13,
          "z0": 8,
          "x1": 52,
          "z1": 23
        },
        "target": [
          35,
          16
        ]
      },
      {
        "name": "West curio spine",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 13,
          "z0": 25,
          "x1": 27,
          "z1": 52
        },
        "target": [
          21,
          33
        ]
      },
      {
        "name": "Cross-gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 29,
          "z0": 39,
          "x1": 65,
          "z1": 52
        },
        "target": [
          47,
          47
        ]
      },
      {
        "name": "East exhibit tower base",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 68,
          "z0": 24,
          "x1": 83,
          "z1": 52
        },
        "target": [
          75,
          35
        ]
      },
      {
        "name": "South archive court",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 49,
          "z0": 55,
          "x1": 83,
          "z1": 69
        },
        "target": [
          69,
          60
        ]
      },
      {
        "name": "West locked stock annex",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 13,
          "z0": 54,
          "x1": 27,
          "z1": 64
        },
        "target": [
          23,
          60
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
        "west gallery"
      ],
      [
        "arcane-display",
        "storage",
        "south archive and west annex"
      ]
    ],
    "signature": "Large crescent-shaped curio hall wrapping a genuine open court with a long cross gallery, asymmetric east display wing, south archive and independent west reserve.",
    "windows": [
      [
        12,
        8
      ],
      [
        12,
        13
      ],
      [
        12,
        18
      ],
      [
        12,
        23
      ],
      [
        13,
        7
      ],
      [
        18,
        7
      ],
      [
        23,
        7
      ],
      [
        28,
        7
      ],
      [
        31,
        24
      ],
      [
        33,
        7
      ],
      [
        36,
        24
      ],
      [
        38,
        7
      ],
      [
        41,
        24
      ],
      [
        43,
        7
      ],
      [
        46,
        24
      ],
      [
        48,
        7
      ],
      [
        51,
        24
      ],
      [
        53,
        12
      ],
      [
        53,
        17
      ],
      [
        53,
        22
      ],
      [
        12,
        28
      ],
      [
        12,
        33
      ],
      [
        12,
        38
      ],
      [
        12,
        43
      ],
      [
        12,
        48
      ],
      [
        12,
        53
      ],
      [
        28,
        27
      ],
      [
        28,
        32
      ],
      [
        28,
        37
      ],
      [
        32,
        38
      ],
      [
        32,
        53
      ],
      [
        37,
        38
      ],
      [
        37,
        53
      ],
      [
        42,
        38
      ],
      [
        42,
        53
      ],
      [
        47,
        38
      ],
      [
        47,
        53
      ],
      [
        52,
        38
      ],
      [
        57,
        38
      ],
      [
        62,
        38
      ],
      [
        67,
        28
      ],
      [
        67,
        33
      ],
      [
        72,
        23
      ],
      [
        77,
        23
      ],
      [
        82,
        23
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
        48,
        57
      ],
      [
        48,
        62
      ],
      [
        48,
        67
      ],
      [
        50,
        70
      ],
      [
        55,
        70
      ],
      [
        60,
        70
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
        12,
        58
      ],
      [
        12,
        63
      ],
      [
        15,
        65
      ],
      [
        20,
        65
      ],
      [
        25,
        65
      ],
      [
        28,
        57
      ],
      [
        28,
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
export function getBuilderASession43(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
