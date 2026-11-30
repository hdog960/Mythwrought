import {repairRoof} from './session09-roof-repairs.mjs';
// S26 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "bakery",
    "biome": "temperate",
    "size": "small",
    "variation": 1,
    "title": "Honeybrook Lanterncourt Bakery",
    "extents": {
      "x": 39,
      "y": 10,
      "z": 35
    },
    "parts": [
      [
        3,
        6,
        15,
        28
      ],
      [
        16,
        20,
        23,
        26
      ],
      [
        24,
        13,
        34,
        30
      ],
      [
        24,
        4,
        30,
        12
      ]
    ],
    "partitions": [
      [
        "x",
        15,
        20,
        26,
        [
          22,
          23
        ]
      ],
      [
        "x",
        24,
        20,
        26,
        [
          22,
          23
        ]
      ],
      [
        "z",
        13,
        24,
        30,
        [
          26,
          27
        ]
      ]
    ],
    "entry": [
      [
        3,
        14
      ],
      [
        3,
        15
      ]
    ],
    "posts": [
      [
        8,
        9
      ],
      [
        10,
        23
      ],
      [
        28,
        17
      ],
      [
        30,
        25
      ],
      [
        27,
        8
      ]
    ],
    "ridge": [
      [
        5,
        8,
        13,
        8
      ],
      [
        5,
        26,
        13,
        26
      ],
      [
        26,
        15,
        32,
        15
      ],
      [
        26,
        28,
        32,
        28
      ],
      [
        26,
        6,
        28,
        6
      ]
    ],
    "fixtures": [
      [
        7,
        16,
        "service-counter",
        "pack5:086"
      ],
      [
        11,
        18,
        "bread-display",
        "pack5:087"
      ],
      [
        27,
        23,
        "unlit-oven",
        "pack5:090"
      ],
      [
        31,
        26,
        "preparation-table",
        "pack4:059"
      ],
      [
        27,
        9,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        7,
        12,
        "unlit-lantern"
      ],
      [
        12,
        24,
        "unlit-lantern"
      ],
      [
        30,
        20,
        "unlit-lantern"
      ],
      [
        28,
        7,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long riverside sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 14,
          "z0": 7,
          "z1": 27
        },
        "target": [
          9,
          17
        ]
      },
      {
        "name": "Rear hearth and preparation hall",
        "uses": [
          "oven",
          "food-preparation"
        ],
        "bounds": {
          "x0": 25,
          "x1": 33,
          "z0": 14,
          "z1": 29
        },
        "target": [
          29,
          24
        ]
      },
      {
        "name": "Narrow north flour store",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 25,
          "x1": 29,
          "z0": 5,
          "z1": 12
        },
        "target": [
          28,
          10
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west paired opening"
      ],
      [
        "sales-floor",
        "food-preparation",
        "offset southern passage"
      ],
      [
        "food-preparation",
        "storage",
        "north internal passage"
      ]
    ],
    "signature": "Long parallel bakery halls joined only at the southern end around an open lantern court; projecting north flour store and static oven.",
    "windows": [
      [
        3,
        11
      ],
      [
        3,
        16
      ],
      [
        3,
        21
      ],
      [
        3,
        26
      ],
      [
        4,
        28
      ],
      [
        8,
        6
      ],
      [
        9,
        28
      ],
      [
        13,
        6
      ],
      [
        14,
        28
      ],
      [
        15,
        10
      ],
      [
        15,
        15
      ],
      [
        18,
        26
      ],
      [
        20,
        20
      ],
      [
        23,
        26
      ],
      [
        24,
        13
      ],
      [
        24,
        18
      ],
      [
        24,
        28
      ],
      [
        25,
        30
      ],
      [
        30,
        30
      ],
      [
        34,
        18
      ],
      [
        34,
        23
      ],
      [
        34,
        28
      ],
      [
        24,
        8
      ],
      [
        27,
        4
      ],
      [
        30,
        5
      ],
      [
        30,
        10
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "desert",
    "size": "small",
    "variation": 4,
    "title": "Saffronwell Stepped Remedy House",
    "extents": {
      "x": 43,
      "y": 10,
      "z": 35
    },
    "parts": [
      [
        5,
        4,
        20,
        16
      ],
      [
        10,
        17,
        16,
        22
      ],
      [
        4,
        23,
        24,
        30
      ],
      [
        25,
        25,
        30,
        28
      ],
      [
        31,
        19,
        38,
        30
      ]
    ],
    "partitions": [
      [
        "z",
        16,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "z",
        23,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        24,
        25,
        28,
        [
          26,
          27
        ]
      ],
      [
        "x",
        31,
        25,
        28,
        [
          26,
          27
        ]
      ]
    ],
    "entry": [
      [
        11,
        4
      ],
      [
        12,
        4
      ]
    ],
    "posts": [
      [
        8,
        8
      ],
      [
        17,
        12
      ],
      [
        8,
        26
      ],
      [
        20,
        27
      ],
      [
        34,
        21
      ],
      [
        35,
        28
      ]
    ],
    "ridge": [
      [
        7,
        6,
        18,
        6
      ],
      [
        6,
        25,
        22,
        25
      ],
      [
        33,
        21,
        36,
        21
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
        17,
        8,
        "bottle-display",
        "pack5:087"
      ],
      [
        8,
        28,
        "unpowered-alchemy-station",
        "pack5:089"
      ],
      [
        19,
        26,
        "preparation-table",
        "pack4:059"
      ],
      [
        34,
        25,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        7,
        "unlit-lantern"
      ],
      [
        7,
        13,
        "unlit-lantern"
      ],
      [
        14,
        28,
        "unlit-lantern"
      ],
      [
        36,
        26,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Shaded public counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "x1": 19,
          "z0": 5,
          "z1": 15
        },
        "target": [
          14,
          11
        ]
      },
      {
        "name": "Wide low alchemy workshop",
        "uses": [
          "alchemy-workspace",
          "bottle-display"
        ],
        "bounds": {
          "x0": 5,
          "x1": 23,
          "z0": 24,
          "z1": 29
        },
        "target": [
          13,
          26
        ]
      },
      {
        "name": "Offset east stockroom",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 32,
          "x1": 37,
          "z0": 20,
          "z1": 29
        },
        "target": [
          35,
          24
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north paired opening"
      ],
      [
        "sales-floor",
        "alchemy-workspace",
        "south shaded neck"
      ],
      [
        "alchemy-workspace",
        "storage",
        "east stepped neck"
      ]
    ],
    "signature": "Long shaded public room and transverse low workshop with narrow displaced east storage wing; static specialist alchemy fixture only.",
    "windows": [
      [
        5,
        5
      ],
      [
        5,
        10
      ],
      [
        5,
        15
      ],
      [
        7,
        4
      ],
      [
        8,
        16
      ],
      [
        17,
        4
      ],
      [
        18,
        16
      ],
      [
        20,
        5
      ],
      [
        20,
        10
      ],
      [
        20,
        15
      ],
      [
        10,
        20
      ],
      [
        16,
        17
      ],
      [
        16,
        22
      ],
      [
        4,
        28
      ],
      [
        5,
        30
      ],
      [
        9,
        23
      ],
      [
        10,
        30
      ],
      [
        15,
        30
      ],
      [
        19,
        23
      ],
      [
        20,
        30
      ],
      [
        25,
        25
      ],
      [
        29,
        28
      ],
      [
        30,
        25
      ],
      [
        31,
        22
      ],
      [
        32,
        19
      ],
      [
        35,
        30
      ],
      [
        37,
        19
      ],
      [
        38,
        21
      ],
      [
        38,
        26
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





export function getBuilderASession26(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
