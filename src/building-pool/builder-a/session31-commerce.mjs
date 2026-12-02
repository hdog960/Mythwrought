import {repairRoof} from './session09-roof-repairs.mjs';
// S31 isolated original 2A designs.
const SPECS=[
  {
    "category": "general-store",
    "biome": "mountain",
    "size": "medium",
    "variation": 4,
    "title": "Granitewind Switchback Mercantile",
    "extents": {
      "x": 60,
      "y": 10,
      "z": 52
    },
    "parts": [
      [
        5,
        5,
        25,
        23
      ],
      [
        26,
        13,
        34,
        20
      ],
      [
        35,
        8,
        53,
        31
      ],
      [
        40,
        32,
        49,
        39
      ],
      [
        19,
        40,
        49,
        46
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        13,
        20,
        [
          16,
          17
        ]
      ],
      [
        "x",
        35,
        13,
        20,
        [
          16,
          17
        ]
      ],
      [
        "z",
        31,
        40,
        49,
        [
          44,
          45
        ]
      ],
      [
        "z",
        40,
        40,
        49,
        [
          44,
          45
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
        18
      ],
      [
        39,
        13
      ],
      [
        48,
        18
      ],
      [
        39,
        25
      ],
      [
        48,
        27
      ],
      [
        44,
        35
      ],
      [
        25,
        43
      ],
      [
        35,
        43
      ]
    ],
    "ridge": [
      [
        7,
        7,
        23,
        7
      ],
      [
        7,
        21,
        23,
        21
      ],
      [
        37,
        10,
        51,
        10
      ],
      [
        37,
        29,
        51,
        29
      ],
      [
        21,
        45,
        47,
        45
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
        9,
        "display-shelves",
        "pack5:087"
      ],
      [
        38,
        18,
        "stock-crate",
        "pack4:057"
      ],
      [
        46,
        24,
        "display-shelves",
        "pack5:087"
      ],
      [
        25,
        42,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        42,
        "preparation-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        8,
        8,
        "unlit-lantern"
      ],
      [
        23,
        17,
        "unlit-lantern"
      ],
      [
        37,
        24,
        "unlit-lantern"
      ],
      [
        51,
        13,
        "unlit-lantern"
      ],
      [
        46,
        44,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Western public market",
        "uses": [
          "sales-floor",
          "service-counter",
          "display-shelves"
        ],
        "bounds": {
          "x0": 6,
          "z0": 6,
          "x1": 24,
          "z1": 22
        },
        "target": [
          15,
          15
        ]
      },
      {
        "name": "Eastern mountain goods hall",
        "uses": [
          "display-shelves",
          "sales-floor"
        ],
        "bounds": {
          "x0": 36,
          "z0": 9,
          "x1": 52,
          "z1": 30
        },
        "target": [
          44,
          20
        ]
      },
      {
        "name": "Long southern stock gallery",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 20,
          "z0": 41,
          "x1": 48,
          "z1": 45
        },
        "target": [
          30,
          43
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
        "covered eastern neck"
      ],
      [
        "display-shelves",
        "storage",
        "south switchback passage"
      ]
    ],
    "signature": "Long stepped mountain mercantile with offset eastern goods hall and a transverse southern stock gallery.",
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
        7,
        23
      ],
      [
        10,
        5
      ],
      [
        12,
        23
      ],
      [
        15,
        5
      ],
      [
        17,
        23
      ],
      [
        20,
        5
      ],
      [
        22,
        23
      ],
      [
        25,
        10
      ],
      [
        27,
        13
      ],
      [
        30,
        20
      ],
      [
        32,
        13
      ],
      [
        35,
        10
      ],
      [
        35,
        25
      ],
      [
        35,
        30
      ],
      [
        37,
        8
      ],
      [
        39,
        31
      ],
      [
        42,
        8
      ],
      [
        47,
        8
      ],
      [
        52,
        8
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
        53,
        27
      ],
      [
        40,
        35
      ],
      [
        49,
        36
      ],
      [
        19,
        41
      ],
      [
        20,
        40
      ],
      [
        24,
        46
      ],
      [
        25,
        40
      ],
      [
        29,
        46
      ],
      [
        30,
        40
      ],
      [
        34,
        46
      ],
      [
        35,
        40
      ],
      [
        39,
        46
      ],
      [
        44,
        46
      ],
      [
        49,
        41
      ]
    ]
  },
  {
    "category": "bank",
    "biome": "snow",
    "size": "large",
    "variation": 1,
    "title": "Wintercrown Seven-Gallery Treasury",
    "extents": {
      "x": 78,
      "y": 10,
      "z": 70
    },
    "parts": [
      [
        23,
        5,
        49,
        23
      ],
      [
        5,
        12,
        22,
        23
      ],
      [
        50,
        15,
        70,
        29
      ],
      [
        23,
        24,
        49,
        38
      ],
      [
        5,
        32,
        22,
        51
      ],
      [
        50,
        35,
        70,
        53
      ],
      [
        23,
        39,
        49,
        61
      ]
    ],
    "partitions": [
      [
        "x",
        23,
        12,
        23,
        [
          17,
          18
        ]
      ],
      [
        "x",
        49,
        15,
        23,
        [
          19,
          20
        ]
      ],
      [
        "z",
        23,
        23,
        49,
        [
          35,
          36
        ]
      ],
      [
        "x",
        23,
        32,
        38,
        [
          34,
          35
        ]
      ],
      [
        "x",
        49,
        35,
        38,
        [
          36,
          37
        ]
      ],
      [
        "z",
        38,
        23,
        49,
        [
          35,
          36
        ]
      ]
    ],
    "entry": [
      [
        35,
        5
      ],
      [
        36,
        5
      ]
    ],
    "posts": [
      [
        28,
        10
      ],
      [
        43,
        11
      ],
      [
        28,
        18
      ],
      [
        43,
        18
      ],
      [
        11,
        16
      ],
      [
        17,
        20
      ],
      [
        55,
        20
      ],
      [
        64,
        24
      ],
      [
        29,
        29
      ],
      [
        43,
        31
      ],
      [
        11,
        40
      ],
      [
        17,
        46
      ],
      [
        55,
        43
      ],
      [
        64,
        47
      ],
      [
        29,
        45
      ],
      [
        43,
        46
      ],
      [
        29,
        55
      ],
      [
        43,
        56
      ]
    ],
    "ridge": [
      [
        25,
        7,
        47,
        7
      ],
      [
        7,
        14,
        20,
        14
      ],
      [
        52,
        17,
        68,
        17
      ],
      [
        25,
        36,
        47,
        36
      ],
      [
        7,
        49,
        20,
        49
      ],
      [
        52,
        51,
        68,
        51
      ],
      [
        25,
        59,
        47,
        59
      ]
    ],
    "fixtures": [
      [
        30,
        12,
        "service-counter",
        "pack5:086"
      ],
      [
        42,
        15,
        "service-counter",
        "pack5:086"
      ],
      [
        12,
        19,
        "administrative-desk",
        "pack4:059"
      ],
      [
        59,
        22,
        "administrative-desk",
        "pack4:059"
      ],
      [
        28,
        33,
        "ledger-display",
        "pack5:087"
      ],
      [
        12,
        44,
        "stock-crate",
        "pack4:057"
      ],
      [
        59,
        46,
        "stock-crate",
        "pack4:057"
      ],
      [
        34,
        49,
        "vault-crate",
        "pack4:057"
      ],
      [
        39,
        56,
        "vault-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        25,
        12,
        "unlit-lantern"
      ],
      [
        47,
        14,
        "unlit-lantern"
      ],
      [
        8,
        18,
        "unlit-lantern"
      ],
      [
        68,
        22,
        "unlit-lantern"
      ],
      [
        31,
        28,
        "unlit-lantern"
      ],
      [
        8,
        46,
        "unlit-lantern"
      ],
      [
        68,
        46,
        "unlit-lantern"
      ],
      [
        26,
        54,
        "unlit-lantern"
      ],
      [
        47,
        54,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North crown public hall",
        "uses": [
          "public-hall",
          "service-counter"
        ],
        "bounds": {
          "x0": 24,
          "z0": 6,
          "x1": 48,
          "z1": 22
        },
        "target": [
          36,
          13
        ]
      },
      {
        "name": "West ledger office",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 6,
          "z0": 13,
          "x1": 22,
          "z1": 22
        },
        "target": [
          14,
          18
        ]
      },
      {
        "name": "East accounts office",
        "uses": [
          "administrative-office"
        ],
        "bounds": {
          "x0": 50,
          "z0": 16,
          "x1": 69,
          "z1": 28
        },
        "target": [
          61,
          21
        ]
      },
      {
        "name": "Central counting gallery",
        "uses": [
          "public-hall"
        ],
        "bounds": {
          "x0": 24,
          "z0": 24,
          "x1": 48,
          "z1": 37
        },
        "target": [
          36,
          30
        ]
      },
      {
        "name": "West archive",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 6,
          "z0": 33,
          "x1": 22,
          "z1": 50
        },
        "target": [
          14,
          42
        ]
      },
      {
        "name": "East archive",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 50,
          "z0": 36,
          "x1": 69,
          "z1": 52
        },
        "target": [
          61,
          44
        ]
      },
      {
        "name": "South secured treasury",
        "uses": [
          "vault"
        ],
        "bounds": {
          "x0": 24,
          "z0": 39,
          "x1": 48,
          "z1": 60
        },
        "target": [
          36,
          53
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-hall",
        "north paired entrance"
      ],
      [
        "public-hall",
        "administrative-office",
        "two office gates"
      ],
      [
        "public-hall",
        "storage",
        "side archive gates"
      ],
      [
        "public-hall",
        "vault",
        "south secured portal"
      ]
    ],
    "signature": "Seven-gallery snow treasury with a long central axis, asymmetric side archives and a broad southern secured chamber.",
    "windows": [
      [
        23,
        7
      ],
      [
        25,
        5
      ],
      [
        30,
        5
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
        5,
        15
      ],
      [
        5,
        20
      ],
      [
        7,
        23
      ],
      [
        8,
        12
      ],
      [
        12,
        23
      ],
      [
        13,
        12
      ],
      [
        17,
        23
      ],
      [
        18,
        12
      ],
      [
        22,
        23
      ],
      [
        50,
        15
      ],
      [
        51,
        29
      ],
      [
        55,
        15
      ],
      [
        56,
        29
      ],
      [
        60,
        15
      ],
      [
        61,
        29
      ],
      [
        65,
        15
      ],
      [
        66,
        29
      ],
      [
        70,
        20
      ],
      [
        70,
        25
      ],
      [
        23,
        27
      ],
      [
        49,
        31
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
        5,
        50
      ],
      [
        8,
        32
      ],
      [
        9,
        51
      ],
      [
        13,
        32
      ],
      [
        14,
        51
      ],
      [
        18,
        32
      ],
      [
        19,
        51
      ],
      [
        50,
        35
      ],
      [
        52,
        53
      ],
      [
        55,
        35
      ],
      [
        57,
        53
      ],
      [
        60,
        35
      ],
      [
        62,
        53
      ],
      [
        65,
        35
      ],
      [
        67,
        53
      ],
      [
        70,
        40
      ],
      [
        70,
        45
      ],
      [
        70,
        50
      ],
      [
        23,
        52
      ],
      [
        23,
        57
      ],
      [
        24,
        61
      ],
      [
        29,
        61
      ],
      [
        34,
        61
      ],
      [
        39,
        61
      ],
      [
        44,
        61
      ],
      [
        49,
        56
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
export function getBuilderASession31(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
