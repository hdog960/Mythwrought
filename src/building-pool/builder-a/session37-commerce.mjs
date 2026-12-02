import {repairRoof} from './session09-roof-repairs.mjs';
// S37 isolated original 2A plans.
const SPECS=[
  {
    "category": "bakery",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Snowmantle Hearthspan Bakery",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        6,
        5,
        25,
        18
      ],
      [
        12,
        19,
        19,
        24
      ],
      [
        4,
        25,
        35,
        34
      ]
    ],
    "partitions": [
      [
        "z",
        18,
        12,
        19,
        [
          15,
          16
        ]
      ],
      [
        "z",
        25,
        12,
        19,
        [
          15,
          16
        ]
      ],
      [
        "x",
        22,
        25,
        34,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      [
        14,
        5
      ],
      [
        15,
        5
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        21,
        12
      ],
      [
        15,
        21
      ],
      [
        9,
        29
      ],
      [
        18,
        30
      ],
      [
        29,
        29
      ]
    ],
    "ridge": [
      [
        8,
        7,
        23,
        7
      ],
      [
        8,
        16,
        23,
        16
      ],
      [
        14,
        20,
        17,
        20
      ],
      [
        6,
        27,
        20,
        27
      ],
      [
        24,
        32,
        33,
        32
      ]
    ],
    "fixtures": [
      [
        9,
        8,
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
        8,
        31,
        "oven",
        "pack5:090"
      ],
      [
        17,
        28,
        "preparation-table",
        "pack4:059"
      ],
      [
        29,
        31,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        14,
        "unlit-lantern"
      ],
      [
        23,
        14,
        "unlit-lantern"
      ],
      [
        6,
        28,
        "unlit-lantern"
      ],
      [
        33,
        30,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Snow shelter counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "z0": 6,
          "x1": 24,
          "z1": 17
        },
        "target": [
          16,
          12
        ]
      },
      {
        "name": "Long shared hearth",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 5,
          "z0": 26,
          "x1": 21,
          "z1": 33
        },
        "target": [
          13,
          30
        ]
      },
      {
        "name": "Dry east flour store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 23,
          "z0": 26,
          "x1": 34,
          "z1": 33
        },
        "target": [
          27,
          30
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
        "neck gallery"
      ],
      [
        "oven",
        "food-preparation",
        "shared hearth"
      ],
      [
        "oven",
        "storage",
        "east double opening"
      ]
    ],
    "signature": "A narrow warm vestibule joins two broad transverse volumes: a north customer hall and a sheltered rear hearth span split from a dry store.",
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
        10,
        5
      ],
      [
        11,
        18
      ],
      [
        20,
        5
      ],
      [
        21,
        18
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
        12,
        21
      ],
      [
        19,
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
        5,
        25
      ],
      [
        8,
        34
      ],
      [
        10,
        25
      ],
      [
        13,
        34
      ],
      [
        18,
        34
      ],
      [
        20,
        25
      ],
      [
        23,
        34
      ],
      [
        25,
        25
      ],
      [
        28,
        34
      ],
      [
        30,
        25
      ],
      [
        33,
        34
      ],
      [
        35,
        30
      ]
    ]
  },
  {
    "category": "bakery",
    "biome": "mountain",
    "size": "small",
    "variation": 5,
    "title": "Cragflour Spur Bakehouse",
    "extents": {
      "x": 46,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        7,
        5,
        19,
        27
      ],
      [
        20,
        8,
        34,
        17
      ],
      [
        13,
        28,
        29,
        37
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        8,
        17,
        [
          12,
          13
        ]
      ],
      [
        "z",
        27,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "x",
        23,
        28,
        37,
        [
          32,
          33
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
        10,
        10
      ],
      [
        15,
        20
      ],
      [
        26,
        11
      ],
      [
        19,
        32
      ],
      [
        27,
        30
      ]
    ],
    "ridge": [
      [
        9,
        7,
        17,
        7
      ],
      [
        9,
        25,
        17,
        25
      ],
      [
        22,
        10,
        32,
        10
      ],
      [
        15,
        35,
        21,
        35
      ],
      [
        25,
        35,
        27,
        35
      ]
    ],
    "fixtures": [
      [
        10,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        16,
        14,
        "bread-display",
        "pack5:087"
      ],
      [
        29,
        13,
        "oven",
        "pack5:090"
      ],
      [
        17,
        30,
        "preparation-table",
        "pack4:059"
      ],
      [
        27,
        34,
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
        17,
        23,
        "unlit-lantern"
      ],
      [
        32,
        15,
        "unlit-lantern"
      ],
      [
        15,
        34,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long ascent sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 6,
          "x1": 18,
          "z1": 26
        },
        "target": [
          13,
          17
        ]
      },
      {
        "name": "Eastern oven spur",
        "uses": [
          "oven"
        ],
        "bounds": {
          "x0": 20,
          "z0": 9,
          "x1": 33,
          "z1": 16
        },
        "target": [
          27,
          14
        ]
      },
      {
        "name": "Southern kneading bench",
        "uses": [
          "food-preparation"
        ],
        "bounds": {
          "x0": 14,
          "z0": 29,
          "x1": 22,
          "z1": 36
        },
        "target": [
          18,
          33
        ]
      },
      {
        "name": "Stone flour reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 24,
          "z0": 29,
          "x1": 28,
          "z1": 36
        },
        "target": [
          26,
          33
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
        "east lateral double doorway"
      ],
      [
        "sales-floor",
        "food-preparation",
        "south double doorway"
      ],
      [
        "food-preparation",
        "storage",
        "east store passage"
      ]
    ],
    "signature": "A long narrow sales spine anchors a lateral oven spur and an offset southern kneading and flour block, with no symmetry between wings.",
    "windows": [
      [
        7,
        6
      ],
      [
        7,
        11
      ],
      [
        7,
        16
      ],
      [
        7,
        21
      ],
      [
        7,
        26
      ],
      [
        9,
        27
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
        19,
        7
      ],
      [
        19,
        22
      ],
      [
        21,
        8
      ],
      [
        24,
        17
      ],
      [
        26,
        8
      ],
      [
        29,
        17
      ],
      [
        31,
        8
      ],
      [
        34,
        12
      ],
      [
        13,
        29
      ],
      [
        13,
        34
      ],
      [
        14,
        37
      ],
      [
        19,
        37
      ],
      [
        21,
        28
      ],
      [
        24,
        37
      ],
      [
        26,
        28
      ],
      [
        29,
        32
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
export function getBuilderASession37(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
