import {repairRoof} from './session09-roof-repairs.mjs';
// S27 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "general-store",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Sunreed Three-Court Provision Exchange",
    "extents": {
      "x": 65,
      "y": 10,
      "z": 53
    },
    "parts": [
      [
        5,
        5,
        24,
        19
      ],
      [
        25,
        10,
        37,
        16
      ],
      [
        38,
        4,
        57,
        23
      ],
      [
        44,
        24,
        51,
        35
      ],
      [
        30,
        36,
        59,
        47
      ],
      [
        13,
        38,
        29,
        44
      ],
      [
        5,
        30,
        12,
        48
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        10,
        16,
        [
          12,
          13
        ]
      ],
      [
        "x",
        38,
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
        44,
        51,
        [
          47,
          48
        ]
      ],
      [
        "z",
        36,
        44,
        51,
        [
          47,
          48
        ]
      ],
      [
        "x",
        30,
        38,
        44,
        [
          40,
          41
        ]
      ],
      [
        "x",
        12,
        38,
        44,
        [
          40,
          41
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
        15
      ],
      [
        43,
        9
      ],
      [
        53,
        18
      ],
      [
        47,
        29
      ],
      [
        35,
        40
      ],
      [
        42,
        44
      ],
      [
        55,
        41
      ],
      [
        19,
        41
      ],
      [
        8,
        34
      ],
      [
        8,
        46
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
        40,
        6,
        55,
        6
      ],
      [
        40,
        21,
        55,
        21
      ],
      [
        32,
        38,
        57,
        38
      ],
      [
        32,
        45,
        57,
        45
      ],
      [
        7,
        32,
        10,
        32
      ]
    ],
    "fixtures": [
      [
        12,
        12,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        10,
        "goods-display",
        "pack5:087"
      ],
      [
        44,
        15,
        "goods-display",
        "pack5:087"
      ],
      [
        52,
        8,
        "stock-crate",
        "pack4:057"
      ],
      [
        36,
        43,
        "stock-crate",
        "pack4:057"
      ],
      [
        55,
        44,
        "preparation-table",
        "pack4:059"
      ],
      [
        8,
        39,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        8,
        16,
        "unlit-lantern"
      ],
      [
        17,
        16,
        "unlit-lantern"
      ],
      [
        41,
        18,
        "unlit-lantern"
      ],
      [
        54,
        12,
        "unlit-lantern"
      ],
      [
        32,
        41,
        "unlit-lantern"
      ],
      [
        52,
        39,
        "unlit-lantern"
      ],
      [
        8,
        44,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Northwest service hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 23,
          "z1": 18
        },
        "target": [
          15,
          13
        ]
      },
      {
        "name": "East merchandise gallery",
        "uses": [
          "display-shelves",
          "goods-display"
        ],
        "bounds": {
          "x0": 39,
          "z0": 5,
          "x1": 56,
          "z1": 22
        },
        "target": [
          48,
          17
        ]
      },
      {
        "name": "Southern freight court",
        "uses": [
          "storage",
          "stockroom"
        ],
        "bounds": {
          "x0": 31,
          "z0": 37,
          "x1": 58,
          "z1": 46
        },
        "target": [
          48,
          42
        ]
      },
      {
        "name": "Western secure stock wing",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 6,
          "z0": 31,
          "x1": 11,
          "z1": 47
        },
        "target": [
          9,
          41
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
        "display-shelves",
        "east covered bridge"
      ],
      [
        "display-shelves",
        "storage",
        "southern freight corridor"
      ],
      [
        "storage",
        "stockroom",
        "west narrow passage"
      ]
    ],
    "signature": "Four asymmetric halls connected in a bent U around an open central yard, with eastern freight neck and narrow west stock wing.",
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
        7,
        19
      ],
      [
        10,
        5
      ],
      [
        12,
        19
      ],
      [
        15,
        5
      ],
      [
        17,
        19
      ],
      [
        20,
        5
      ],
      [
        22,
        19
      ],
      [
        24,
        8
      ],
      [
        24,
        18
      ],
      [
        25,
        10
      ],
      [
        28,
        16
      ],
      [
        30,
        10
      ],
      [
        33,
        16
      ],
      [
        35,
        10
      ],
      [
        38,
        6
      ],
      [
        38,
        21
      ],
      [
        39,
        23
      ],
      [
        42,
        4
      ],
      [
        47,
        4
      ],
      [
        52,
        4
      ],
      [
        54,
        23
      ],
      [
        57,
        9
      ],
      [
        57,
        14
      ],
      [
        57,
        19
      ],
      [
        44,
        28
      ],
      [
        44,
        33
      ],
      [
        51,
        27
      ],
      [
        51,
        32
      ],
      [
        30,
        45
      ],
      [
        31,
        47
      ],
      [
        33,
        36
      ],
      [
        36,
        47
      ],
      [
        38,
        36
      ],
      [
        41,
        47
      ],
      [
        43,
        36
      ],
      [
        46,
        47
      ],
      [
        51,
        47
      ],
      [
        53,
        36
      ],
      [
        56,
        47
      ],
      [
        58,
        36
      ],
      [
        59,
        38
      ],
      [
        59,
        43
      ],
      [
        14,
        38
      ],
      [
        17,
        44
      ],
      [
        19,
        38
      ],
      [
        22,
        44
      ],
      [
        24,
        38
      ],
      [
        27,
        44
      ],
      [
        29,
        38
      ],
      [
        5,
        35
      ],
      [
        5,
        40
      ],
      [
        5,
        45
      ],
      [
        9,
        48
      ],
      [
        10,
        30
      ],
      [
        12,
        34
      ]
    ]
  },
  {
    "category": "pet-shop",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Rimewhisker Warming Lodge",
    "extents": {
      "x": 39,
      "y": 10,
      "z": 40
    },
    "parts": [
      [
        4,
        5,
        18,
        19
      ],
      [
        10,
        20,
        15,
        25
      ],
      [
        4,
        26,
        24,
        35
      ],
      [
        19,
        9,
        25,
        15
      ],
      [
        26,
        4,
        34,
        22
      ]
    ],
    "partitions": [
      [
        "z",
        19,
        10,
        15,
        [
          12,
          13
        ]
      ],
      [
        "z",
        26,
        10,
        15,
        [
          12,
          13
        ]
      ],
      [
        "x",
        18,
        9,
        15,
        [
          11,
          12
        ]
      ],
      [
        "x",
        26,
        9,
        15,
        [
          11,
          12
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
        8,
        9
      ],
      [
        15,
        15
      ],
      [
        8,
        29
      ],
      [
        19,
        31
      ],
      [
        30,
        8
      ],
      [
        30,
        18
      ]
    ],
    "ridge": [
      [
        6,
        7,
        16,
        7
      ],
      [
        6,
        17,
        16,
        17
      ],
      [
        6,
        28,
        22,
        28
      ],
      [
        28,
        6,
        32,
        6
      ],
      [
        28,
        20,
        32,
        20
      ]
    ],
    "fixtures": [
      [
        7,
        12,
        "service-counter",
        "pack5:086"
      ],
      [
        15,
        8,
        "pet-supply-display",
        "pack5:087"
      ],
      [
        9,
        32,
        "animal-care-table",
        "pack4:059"
      ],
      [
        20,
        28,
        "supply-crate",
        "pack4:057"
      ],
      [
        29,
        14,
        "pet-supply-display",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        13,
        9,
        "unlit-lantern"
      ],
      [
        8,
        16,
        "unlit-lantern"
      ],
      [
        16,
        33,
        "unlit-lantern"
      ],
      [
        32,
        17,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Public winter supply hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 6,
          "x1": 17,
          "z1": 18
        },
        "target": [
          12,
          14
        ]
      },
      {
        "name": "South animal care room",
        "uses": [
          "empty-animal-display",
          "animal-care",
          "shelter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 27,
          "x1": 23,
          "z1": 34
        },
        "target": [
          14,
          30
        ]
      },
      {
        "name": "East insulated supplies",
        "uses": [
          "storage",
          "pet-supply-display"
        ],
        "bounds": {
          "x0": 27,
          "z0": 5,
          "x1": 33,
          "z1": 21
        },
        "target": [
          31,
          12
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
        "south insulated neck"
      ],
      [
        "sales-floor",
        "storage",
        "east covered neck"
      ]
    ],
    "signature": "Compact snowy three-wing care lodge with asymmetric southern warming room, narrow enclosed connector and eastern supply footprint.",
    "windows": [
      [
        4,
        8
      ],
      [
        4,
        13
      ],
      [
        4,
        18
      ],
      [
        5,
        5
      ],
      [
        7,
        19
      ],
      [
        15,
        5
      ],
      [
        17,
        19
      ],
      [
        18,
        6
      ],
      [
        18,
        16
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
        15,
        20
      ],
      [
        15,
        25
      ],
      [
        4,
        28
      ],
      [
        4,
        33
      ],
      [
        5,
        35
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
        15,
        35
      ],
      [
        18,
        26
      ],
      [
        20,
        35
      ],
      [
        23,
        26
      ],
      [
        24,
        28
      ],
      [
        24,
        33
      ],
      [
        20,
        15
      ],
      [
        22,
        9
      ],
      [
        25,
        15
      ],
      [
        26,
        7
      ],
      [
        26,
        17
      ],
      [
        27,
        4
      ],
      [
        31,
        22
      ],
      [
        32,
        4
      ],
      [
        34,
        8
      ],
      [
        34,
        13
      ],
      [
        34,
        18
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





export function getBuilderASession27(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
