import {repairRoof} from './session09-roof-repairs.mjs';
// S32 isolated original 2A designs.
const SPECS=[
  {
    "category": "pet-shop",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 2,
    "title": "Mosswhistle Lantern Menagerie",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        6,
        6,
        24,
        20
      ],
      [
        13,
        21,
        20,
        28
      ],
      [
        5,
        29,
        25,
        36
      ],
      [
        25,
        11,
        35,
        17
      ],
      [
        26,
        18,
        35,
        25
      ]
    ],
    "partitions": [
      [
        "z",
        20,
        13,
        20,
        [
          16,
          17
        ]
      ],
      [
        "z",
        29,
        13,
        20,
        [
          16,
          17
        ]
      ],
      [
        "x",
        24,
        11,
        17,
        [
          14,
          15
        ]
      ]
    ],
    "entry": [
      [
        13,
        6
      ],
      [
        14,
        6
      ]
    ],
    "posts": [
      [
        10,
        11
      ],
      [
        19,
        15
      ],
      [
        16,
        24
      ],
      [
        10,
        32
      ],
      [
        21,
        32
      ],
      [
        30,
        14
      ],
      [
        31,
        21
      ]
    ],
    "ridge": [
      [
        8,
        8,
        22,
        8
      ],
      [
        8,
        18,
        22,
        18
      ],
      [
        7,
        34,
        23,
        34
      ],
      [
        27,
        12,
        33,
        12
      ],
      [
        28,
        23,
        33,
        23
      ]
    ],
    "fixtures": [
      [
        9,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        20,
        10,
        "pet-supply-display",
        "pack5:087"
      ],
      [
        10,
        34,
        "supply-crate",
        "pack4:057"
      ],
      [
        22,
        34,
        "animal-care-table",
        "pack4:059"
      ],
      [
        30,
        19,
        "animal-care-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        8,
        9,
        "unlit-lantern"
      ],
      [
        22,
        16,
        "unlit-lantern"
      ],
      [
        8,
        31,
        "unlit-lantern"
      ],
      [
        33,
        22,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Lantern supply hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 7,
          "x1": 23,
          "z1": 19
        },
        "target": [
          15,
          13
        ]
      },
      {
        "name": "South feed and bedding reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 6,
          "z0": 30,
          "x1": 24,
          "z1": 35
        },
        "target": [
          18,
          32
        ]
      },
      {
        "name": "East sheltered empty display",
        "uses": [
          "empty-animal-display",
          "animal-care"
        ],
        "bounds": {
          "x0": 26,
          "z0": 12,
          "x1": 34,
          "z1": 24
        },
        "target": [
          29,
          16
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
        "storage",
        "south covered passage"
      ],
      [
        "sales-floor",
        "animal-care",
        "east sheltered gate"
      ],
      [
        "sales-floor",
        "empty-animal-display",
        "east sheltered gate"
      ]
    ],
    "signature": "A wooded pet-supply house with an offset eastern care wing and broad shallow south stock hall connected by a narrow lantern passage.",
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
        6,
        19
      ],
      [
        9,
        6
      ],
      [
        10,
        20
      ],
      [
        19,
        6
      ],
      [
        13,
        22
      ],
      [
        13,
        27
      ],
      [
        20,
        25
      ],
      [
        5,
        30
      ],
      [
        5,
        35
      ],
      [
        6,
        29
      ],
      [
        9,
        36
      ],
      [
        11,
        29
      ],
      [
        14,
        36
      ],
      [
        19,
        36
      ],
      [
        21,
        29
      ],
      [
        24,
        36
      ],
      [
        25,
        30
      ],
      [
        25,
        35
      ],
      [
        29,
        11
      ],
      [
        34,
        11
      ],
      [
        35,
        15
      ],
      [
        26,
        19
      ],
      [
        26,
        24
      ],
      [
        30,
        25
      ],
      [
        35,
        20
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "desert",
    "size": "small",
    "variation": 4,
    "title": "Saffronrise Crescent Hearth",
    "extents": {
      "x": 44,
      "y": 10,
      "z": 42
    },
    "parts": [
      [
        5,
        5,
        20,
        17
      ],
      [
        21,
        10,
        28,
        16
      ],
      [
        29,
        5,
        37,
        25
      ],
      [
        17,
        26,
        37,
        33
      ],
      [
        5,
        26,
        16,
        35
      ],
      [
        5,
        18,
        11,
        25
      ]
    ],
    "partitions": [
      [
        "x",
        20,
        10,
        16,
        [
          13,
          14
        ]
      ],
      [
        "x",
        29,
        10,
        16,
        [
          13,
          14
        ]
      ],
      [
        "z",
        26,
        29,
        37,
        [
          32,
          33
        ]
      ],
      [
        "x",
        16,
        26,
        33,
        [
          29,
          30
        ]
      ],
      [
        "z",
        17,
        5,
        11,
        [
          8,
          9
        ]
      ],
      [
        "z",
        26,
        5,
        11,
        [
          8,
          9
        ]
      ]
    ],
    "entry": [
      [
        12,
        5
      ],
      [
        13,
        5
      ]
    ],
    "posts": [
      [
        9,
        10
      ],
      [
        16,
        13
      ],
      [
        32,
        9
      ],
      [
        33,
        20
      ],
      [
        25,
        29
      ],
      [
        32,
        30
      ],
      [
        10,
        30
      ]
    ],
    "ridge": [
      [
        7,
        7,
        18,
        7
      ],
      [
        7,
        15,
        18,
        15
      ],
      [
        31,
        7,
        35,
        7
      ],
      [
        31,
        23,
        35,
        23
      ],
      [
        19,
        31,
        35,
        31
      ],
      [
        7,
        33,
        14,
        33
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
        16,
        9,
        "bread-display",
        "pack5:087"
      ],
      [
        34,
        14,
        "unlit-oven",
        "pack5:090"
      ],
      [
        31,
        22,
        "preparation-table",
        "pack4:059"
      ],
      [
        24,
        28,
        "stock-crate",
        "pack4:057"
      ],
      [
        9,
        33,
        "preparation-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        7,
        8,
        "unlit-lantern"
      ],
      [
        18,
        15,
        "unlit-lantern"
      ],
      [
        31,
        11,
        "unlit-lantern"
      ],
      [
        35,
        21,
        "unlit-lantern"
      ],
      [
        28,
        28,
        "unlit-lantern"
      ],
      [
        13,
        32,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North bread counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 19,
          "z1": 16
        },
        "target": [
          14,
          12
        ]
      },
      {
        "name": "Eastern baking chamber",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 30,
          "z0": 6,
          "x1": 36,
          "z1": 24
        },
        "target": [
          32,
          16
        ]
      },
      {
        "name": "South flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 18,
          "z0": 27,
          "x1": 36,
          "z1": 32
        },
        "target": [
          26,
          30
        ]
      },
      {
        "name": "West cooling room",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 6,
          "z0": 27,
          "x1": 15,
          "z1": 34
        },
        "target": [
          11,
          29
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
        "storage",
        "south hearth gate"
      ],
      [
        "storage",
        "food-preparation",
        "west reserve gate"
      ]
    ],
    "signature": "A low desert bakery surrounding an open cooling court, with a long eastern baking chamber and independent west cooling return.",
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
        10,
        5
      ],
      [
        13,
        17
      ],
      [
        15,
        5
      ],
      [
        18,
        17
      ],
      [
        24,
        16
      ],
      [
        25,
        10
      ],
      [
        29,
        6
      ],
      [
        29,
        21
      ],
      [
        30,
        5
      ],
      [
        35,
        5
      ],
      [
        37,
        8
      ],
      [
        37,
        13
      ],
      [
        37,
        18
      ],
      [
        37,
        23
      ],
      [
        17,
        33
      ],
      [
        19,
        26
      ],
      [
        22,
        33
      ],
      [
        24,
        26
      ],
      [
        27,
        33
      ],
      [
        32,
        33
      ],
      [
        37,
        28
      ],
      [
        5,
        30
      ],
      [
        10,
        35
      ],
      [
        14,
        26
      ],
      [
        15,
        35
      ],
      [
        16,
        34
      ],
      [
        5,
        20
      ],
      [
        5,
        25
      ],
      [
        11,
        19
      ],
      [
        11,
        24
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
export function getBuilderASession32(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
