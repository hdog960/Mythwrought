import {repairRoof} from './session09-roof-repairs.mjs';
// S29 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "bakery",
    "biome": "snow",
    "size": "medium",
    "variation": 2,
    "title": "Frostloaf Lantern Hearth",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 52
    },
    "parts": [
      [
        5,
        5,
        24,
        21
      ],
      [
        25,
        12,
        32,
        18
      ],
      [
        33,
        8,
        53,
        28
      ],
      [
        40,
        29,
        46,
        35
      ],
      [
        29,
        36,
        53,
        46
      ],
      [
        20,
        39,
        28,
        44
      ],
      [
        7,
        33,
        19,
        46
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        12,
        18,
        [
          14,
          15
        ]
      ],
      [
        "x",
        33,
        12,
        18,
        [
          14,
          15
        ]
      ],
      [
        "z",
        28,
        40,
        46,
        [
          42,
          43
        ]
      ],
      [
        "z",
        36,
        40,
        46,
        [
          42,
          43
        ]
      ],
      [
        "x",
        29,
        39,
        44,
        [
          41,
          42
        ]
      ],
      [
        "x",
        19,
        39,
        44,
        [
          41,
          42
        ]
      ]
    ],
    "entry": [
      [
        13,
        5
      ],
      [
        14,
        5
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        20,
        17
      ],
      [
        38,
        13
      ],
      [
        48,
        22
      ],
      [
        43,
        32
      ],
      [
        34,
        40
      ],
      [
        49,
        42
      ],
      [
        12,
        37
      ],
      [
        12,
        43
      ]
    ],
    "ridge": [
      [
        7,
        7,
        22,
        7
      ],
      [
        7,
        19,
        22,
        19
      ],
      [
        35,
        10,
        51,
        10
      ],
      [
        35,
        26,
        51,
        26
      ],
      [
        31,
        38,
        51,
        38
      ],
      [
        31,
        44,
        51,
        44
      ],
      [
        9,
        35,
        17,
        35
      ]
    ],
    "fixtures": [
      [
        11,
        13,
        "service-counter",
        "pack5:086"
      ],
      [
        18,
        10,
        "bread-display",
        "pack5:087"
      ],
      [
        39,
        20,
        "unlit-oven",
        "pack5:090"
      ],
      [
        48,
        24,
        "preparation-table",
        "pack4:059"
      ],
      [
        34,
        43,
        "stock-crate",
        "pack4:057"
      ],
      [
        48,
        40,
        "stock-crate",
        "pack4:057"
      ],
      [
        10,
        41,
        "preparation-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        8,
        15,
        "unlit-lantern"
      ],
      [
        21,
        13,
        "unlit-lantern"
      ],
      [
        35,
        16,
        "unlit-lantern"
      ],
      [
        50,
        14,
        "unlit-lantern"
      ],
      [
        31,
        41,
        "unlit-lantern"
      ],
      [
        51,
        43,
        "unlit-lantern"
      ],
      [
        15,
        44,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Snowfront bread hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 23,
          "z1": 20
        },
        "target": [
          16,
          14
        ]
      },
      {
        "name": "East baking hearth",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 34,
          "z0": 9,
          "x1": 52,
          "z1": 27
        },
        "target": [
          45,
          18
        ]
      },
      {
        "name": "South flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 30,
          "z0": 37,
          "x1": 52,
          "z1": 45
        },
        "target": [
          42,
          41
        ]
      },
      {
        "name": "West finishing room",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 8,
          "z0": 34,
          "x1": 18,
          "z1": 45
        },
        "target": [
          14,
          39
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
        "oven",
        "covered eastern neck"
      ],
      [
        "oven",
        "storage",
        "southern delivery neck"
      ],
      [
        "storage",
        "food-preparation",
        "west finishing corridor"
      ]
    ],
    "signature": "Asymmetric winter bakery with a broad eastern hearth hall, long flour reserve and detached-looking finishing wing joined by a narrow covered passage.",
    "windows": [
      [
        5,
        10
      ],
      [
        5,
        15
      ],
      [
        5,
        20
      ],
      [
        8,
        21
      ],
      [
        10,
        5
      ],
      [
        13,
        21
      ],
      [
        15,
        5
      ],
      [
        18,
        21
      ],
      [
        20,
        5
      ],
      [
        23,
        21
      ],
      [
        24,
        8
      ],
      [
        26,
        12
      ],
      [
        29,
        18
      ],
      [
        31,
        12
      ],
      [
        33,
        11
      ],
      [
        33,
        21
      ],
      [
        33,
        26
      ],
      [
        34,
        8
      ],
      [
        34,
        28
      ],
      [
        39,
        8
      ],
      [
        39,
        28
      ],
      [
        44,
        8
      ],
      [
        49,
        8
      ],
      [
        49,
        28
      ],
      [
        53,
        11
      ],
      [
        53,
        16
      ],
      [
        53,
        21
      ],
      [
        53,
        26
      ],
      [
        40,
        30
      ],
      [
        40,
        35
      ],
      [
        46,
        32
      ],
      [
        29,
        38
      ],
      [
        33,
        36
      ],
      [
        33,
        46
      ],
      [
        38,
        36
      ],
      [
        38,
        46
      ],
      [
        43,
        46
      ],
      [
        48,
        36
      ],
      [
        48,
        46
      ],
      [
        53,
        41
      ],
      [
        22,
        39
      ],
      [
        22,
        44
      ],
      [
        27,
        39
      ],
      [
        27,
        44
      ],
      [
        7,
        34
      ],
      [
        7,
        39
      ],
      [
        7,
        44
      ],
      [
        8,
        46
      ],
      [
        9,
        33
      ],
      [
        13,
        46
      ],
      [
        14,
        33
      ],
      [
        18,
        46
      ],
      [
        19,
        38
      ]
    ]
  },
  {
    "category": "pet-shop",
    "biome": "desert",
    "size": "small",
    "variation": 4,
    "title": "Dunepaw Oasis Supply Lodge",
    "extents": {
      "x": 42,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        5,
        5,
        19,
        22
      ],
      [
        20,
        15,
        26,
        20
      ],
      [
        27,
        10,
        35,
        25
      ],
      [
        27,
        26,
        33,
        31
      ],
      [
        12,
        32,
        34,
        35
      ],
      [
        5,
        26,
        11,
        35
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        15,
        20,
        [
          17,
          18
        ]
      ],
      [
        "x",
        27,
        15,
        20,
        [
          17,
          18
        ]
      ],
      [
        "z",
        25,
        27,
        33,
        [
          29,
          30
        ]
      ],
      [
        "z",
        32,
        27,
        33,
        [
          29,
          30
        ]
      ],
      [
        "x",
        11,
        32,
        35,
        [
          33,
          34
        ]
      ]
    ],
    "entry": [
      [
        10,
        5
      ],
      [
        11,
        5
      ]
    ],
    "posts": [
      [
        9,
        10
      ],
      [
        15,
        18
      ],
      [
        31,
        14
      ],
      [
        31,
        22
      ],
      [
        30,
        29
      ],
      [
        8,
        29
      ]
    ],
    "ridge": [
      [
        7,
        7,
        17,
        7
      ],
      [
        7,
        20,
        17,
        20
      ],
      [
        29,
        12,
        33,
        12
      ],
      [
        29,
        23,
        33,
        23
      ],
      [
        14,
        33,
        18,
        33
      ],
      [
        22,
        33,
        26,
        33
      ]
    ],
    "fixtures": [
      [
        8,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        15,
        9,
        "pet-supply-display",
        "pack5:087"
      ],
      [
        31,
        18,
        "animal-care-table",
        "pack4:059"
      ],
      [
        8,
        32,
        "supply-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        8,
        "unlit-lantern"
      ],
      [
        16,
        16,
        "unlit-lantern"
      ],
      [
        29,
        13,
        "unlit-lantern"
      ],
      [
        33,
        23,
        "unlit-lantern"
      ],
      [
        8,
        28,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Shaded public supplies",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 18,
          "z1": 21
        },
        "target": [
          12,
          13
        ]
      },
      {
        "name": "East sheltered care room",
        "uses": [
          "empty-animal-display",
          "animal-care",
          "shelter"
        ],
        "bounds": {
          "x0": 28,
          "z0": 11,
          "x1": 34,
          "z1": 24
        },
        "target": [
          30,
          20
        ]
      },
      {
        "name": "West dry supply room",
        "uses": [
          "storage",
          "pet-supply-display"
        ],
        "bounds": {
          "x0": 6,
          "z0": 27,
          "x1": 10,
          "z1": 34
        },
        "target": [
          9,
          31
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
        "animal-care",
        "east shaded link"
      ],
      [
        "animal-care",
        "storage",
        "south bent passage"
      ]
    ],
    "signature": "Long bent desert supply lodge around a sheltered outdoor pocket with a narrow southern stock passage.",
    "windows": [
      [
        5,
        10
      ],
      [
        5,
        15
      ],
      [
        5,
        20
      ],
      [
        6,
        22
      ],
      [
        11,
        22
      ],
      [
        15,
        5
      ],
      [
        16,
        22
      ],
      [
        19,
        8
      ],
      [
        19,
        13
      ],
      [
        20,
        15
      ],
      [
        20,
        20
      ],
      [
        25,
        15
      ],
      [
        25,
        20
      ],
      [
        27,
        14
      ],
      [
        27,
        24
      ],
      [
        30,
        10
      ],
      [
        35,
        15
      ],
      [
        35,
        20
      ],
      [
        27,
        29
      ],
      [
        33,
        26
      ],
      [
        33,
        31
      ],
      [
        15,
        35
      ],
      [
        16,
        32
      ],
      [
        20,
        35
      ],
      [
        21,
        32
      ],
      [
        25,
        35
      ],
      [
        26,
        32
      ],
      [
        30,
        35
      ],
      [
        34,
        33
      ],
      [
        5,
        30
      ],
      [
        8,
        26
      ],
      [
        10,
        35
      ],
      [
        11,
        27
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





export function getBuilderASession29(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
