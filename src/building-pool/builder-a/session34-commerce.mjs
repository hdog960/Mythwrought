import {repairRoof} from './session09-roof-repairs.mjs';
// S34 isolated original 2A designs.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Sunwhisker Oasis Menagerie",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 51
    },
    "parts": [
      [
        7,
        5,
        26,
        21
      ],
      [
        27,
        10,
        34,
        16
      ],
      [
        35,
        5,
        49,
        20
      ],
      [
        39,
        21,
        49,
        28
      ],
      [
        33,
        29,
        51,
        42
      ],
      [
        9,
        22,
        18,
        30
      ],
      [
        6,
        31,
        27,
        42
      ]
    ],
    "partitions": [
      [
        "x",
        26,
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
        20,
        39,
        49,
        [
          43,
          44
        ]
      ],
      [
        "z",
        29,
        39,
        49,
        [
          43,
          44
        ]
      ],
      [
        "z",
        21,
        9,
        18,
        [
          13,
          14
        ]
      ],
      [
        "z",
        31,
        9,
        18,
        [
          13,
          14
        ]
      ]
    ],
    "entry": [
      [
        15,
        5
      ],
      [
        16,
        5
      ]
    ],
    "posts": [
      [
        12,
        10
      ],
      [
        21,
        14
      ],
      [
        30,
        13
      ],
      [
        40,
        10
      ],
      [
        45,
        16
      ],
      [
        44,
        25
      ],
      [
        38,
        34
      ],
      [
        45,
        37
      ],
      [
        13,
        26
      ],
      [
        12,
        36
      ],
      [
        21,
        36
      ]
    ],
    "ridge": [
      [
        9,
        7,
        24,
        7
      ],
      [
        9,
        19,
        24,
        19
      ],
      [
        37,
        7,
        47,
        7
      ],
      [
        37,
        18,
        47,
        18
      ],
      [
        35,
        40,
        49,
        40
      ],
      [
        8,
        40,
        25,
        40
      ]
    ],
    "fixtures": [
      [
        10,
        15,
        "service-counter",
        "pack5:086"
      ],
      [
        23,
        9,
        "pet-supply-display",
        "pack5:087"
      ],
      [
        40,
        15,
        "animal-care-table",
        "pack4:059"
      ],
      [
        46,
        33,
        "animal-care-table",
        "pack4:059"
      ],
      [
        36,
        38,
        "stock-crate",
        "pack4:057"
      ],
      [
        10,
        37,
        "stock-crate",
        "pack4:057"
      ],
      [
        23,
        39,
        "pet-supply-display",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        9,
        8,
        "unlit-lantern"
      ],
      [
        24,
        18,
        "unlit-lantern"
      ],
      [
        37,
        10,
        "unlit-lantern"
      ],
      [
        48,
        18,
        "unlit-lantern"
      ],
      [
        35,
        33,
        "unlit-lantern"
      ],
      [
        8,
        33,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North oasis supply counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 6,
          "x1": 25,
          "z1": 20
        },
        "target": [
          18,
          13
        ]
      },
      {
        "name": "East sheltered empty display",
        "uses": [
          "empty-animal-display",
          "animal-care"
        ],
        "bounds": {
          "x0": 36,
          "z0": 6,
          "x1": 48,
          "z1": 19
        },
        "target": [
          42,
          13
        ]
      },
      {
        "name": "Southeast care gallery",
        "uses": [
          "animal-care",
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 34,
          "z0": 30,
          "x1": 50,
          "z1": 41
        },
        "target": [
          41,
          36
        ]
      },
      {
        "name": "Southwest feed reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 7,
          "z0": 32,
          "x1": 26,
          "z1": 41
        },
        "target": [
          17,
          37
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
        "east covered neck"
      ],
      [
        "animal-care",
        "empty-animal-display",
        "east display gallery"
      ],
      [
        "sales-floor",
        "storage",
        "west feed passage"
      ]
    ],
    "signature": "Two unequal southern wings embrace an open desert courtyard; sheltered animal display and feed storage use separate return galleries.",
    "windows": [
      [
        7,
        8
      ],
      [
        7,
        13
      ],
      [
        7,
        18
      ],
      [
        10,
        5
      ],
      [
        19,
        21
      ],
      [
        20,
        5
      ],
      [
        24,
        21
      ],
      [
        25,
        5
      ],
      [
        26,
        9
      ],
      [
        26,
        19
      ],
      [
        29,
        16
      ],
      [
        30,
        10
      ],
      [
        34,
        16
      ],
      [
        40,
        5
      ],
      [
        45,
        5
      ],
      [
        49,
        6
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
        39,
        21
      ],
      [
        39,
        26
      ],
      [
        49,
        21
      ],
      [
        49,
        26
      ],
      [
        33,
        32
      ],
      [
        33,
        37
      ],
      [
        36,
        29
      ],
      [
        38,
        42
      ],
      [
        43,
        42
      ],
      [
        48,
        42
      ],
      [
        51,
        34
      ],
      [
        51,
        39
      ],
      [
        9,
        26
      ],
      [
        18,
        22
      ],
      [
        18,
        27
      ],
      [
        6,
        34
      ],
      [
        6,
        39
      ],
      [
        8,
        42
      ],
      [
        13,
        42
      ],
      [
        18,
        42
      ],
      [
        19,
        31
      ],
      [
        23,
        42
      ],
      [
        24,
        31
      ],
      [
        27,
        33
      ],
      [
        27,
        38
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "temperate",
    "size": "medium",
    "variation": 4,
    "title": "Bramblehearth Orchard Bakehouse",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 50
    },
    "parts": [
      [
        6,
        5,
        27,
        18
      ],
      [
        28,
        10,
        40,
        16
      ],
      [
        41,
        5,
        53,
        24
      ],
      [
        36,
        25,
        53,
        33
      ],
      [
        20,
        34,
        53,
        42
      ],
      [
        9,
        27,
        19,
        42
      ],
      [
        10,
        19,
        17,
        26
      ]
    ],
    "partitions": [
      [
        "x",
        27,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        41,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "z",
        24,
        41,
        53,
        [
          46,
          47
        ]
      ],
      [
        "z",
        34,
        36,
        53,
        [
          44,
          45
        ]
      ],
      [
        "x",
        20,
        34,
        42,
        [
          37,
          38
        ]
      ],
      [
        "z",
        18,
        10,
        17,
        [
          13,
          14
        ]
      ],
      [
        "z",
        27,
        10,
        17,
        [
          13,
          14
        ]
      ]
    ],
    "entry": [
      [
        15,
        5
      ],
      [
        16,
        5
      ]
    ],
    "posts": [
      [
        11,
        10
      ],
      [
        22,
        13
      ],
      [
        34,
        13
      ],
      [
        46,
        10
      ],
      [
        47,
        19
      ],
      [
        44,
        29
      ],
      [
        27,
        38
      ],
      [
        38,
        38
      ],
      [
        49,
        38
      ],
      [
        13,
        33
      ],
      [
        15,
        39
      ]
    ],
    "ridge": [
      [
        8,
        7,
        25,
        7
      ],
      [
        8,
        16,
        25,
        16
      ],
      [
        43,
        7,
        51,
        7
      ],
      [
        43,
        22,
        51,
        22
      ],
      [
        22,
        40,
        51,
        40
      ],
      [
        11,
        40,
        17,
        40
      ]
    ],
    "fixtures": [
      [
        10,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        22,
        9,
        "bread-display",
        "pack5:087"
      ],
      [
        49,
        14,
        "unlit-oven",
        "pack5:090"
      ],
      [
        43,
        20,
        "preparation-table",
        "pack4:059"
      ],
      [
        25,
        37,
        "stock-crate",
        "pack4:057"
      ],
      [
        32,
        38,
        "preparation-table",
        "pack4:059"
      ],
      [
        12,
        37,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        8,
        "unlit-lantern"
      ],
      [
        25,
        15,
        "unlit-lantern"
      ],
      [
        43,
        10,
        "unlit-lantern"
      ],
      [
        51,
        21,
        "unlit-lantern"
      ],
      [
        22,
        36,
        "unlit-lantern"
      ],
      [
        11,
        29,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Orchard bread counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 6,
          "x1": 26,
          "z1": 17
        },
        "target": [
          18,
          12
        ]
      },
      {
        "name": "East hearth kitchen",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 42,
          "z0": 6,
          "x1": 52,
          "z1": 23
        },
        "target": [
          48,
          17
        ]
      },
      {
        "name": "South cooling and flour hall",
        "uses": [
          "storage",
          "food-preparation"
        ],
        "bounds": {
          "x0": 21,
          "z0": 35,
          "x1": 52,
          "z1": 41
        },
        "target": [
          35,
          38
        ]
      },
      {
        "name": "West orchard reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 10,
          "z0": 28,
          "x1": 18,
          "z1": 41
        },
        "target": [
          14,
          36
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
        "east covered neck"
      ],
      [
        "oven",
        "food-preparation",
        "south kitchen return"
      ],
      [
        "food-preparation",
        "storage",
        "south reserve gate"
      ],
      [
        "sales-floor",
        "storage",
        "west orchard passage"
      ]
    ],
    "signature": "An orchard bakehouse with a low public bread hall, tall eastern hearth wing, long cooling gallery and sheltered western return enclosing a planted court.",
    "windows": [
      [
        6,
        9
      ],
      [
        6,
        14
      ],
      [
        7,
        18
      ],
      [
        10,
        5
      ],
      [
        20,
        5
      ],
      [
        22,
        18
      ],
      [
        25,
        5
      ],
      [
        27,
        8
      ],
      [
        29,
        16
      ],
      [
        30,
        10
      ],
      [
        34,
        16
      ],
      [
        35,
        10
      ],
      [
        39,
        16
      ],
      [
        40,
        10
      ],
      [
        41,
        9
      ],
      [
        41,
        19
      ],
      [
        41,
        24
      ],
      [
        45,
        5
      ],
      [
        50,
        5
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
        53,
        17
      ],
      [
        53,
        22
      ],
      [
        36,
        29
      ],
      [
        40,
        25
      ],
      [
        53,
        27
      ],
      [
        53,
        32
      ],
      [
        21,
        34
      ],
      [
        23,
        42
      ],
      [
        26,
        34
      ],
      [
        28,
        42
      ],
      [
        31,
        34
      ],
      [
        33,
        42
      ],
      [
        38,
        42
      ],
      [
        43,
        42
      ],
      [
        48,
        42
      ],
      [
        53,
        37
      ],
      [
        9,
        31
      ],
      [
        9,
        36
      ],
      [
        9,
        41
      ],
      [
        13,
        42
      ],
      [
        18,
        27
      ],
      [
        18,
        42
      ],
      [
        19,
        31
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
        17,
        23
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
export function getBuilderASession34(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
