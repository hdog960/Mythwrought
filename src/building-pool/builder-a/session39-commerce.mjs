import {repairRoof} from './session09-roof-repairs.mjs';
// S39 isolated original coordinate plans.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "snow",
    "size": "medium",
    "variation": 2,
    "title": "Rimeglass Forked Reliquary",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        25,
        6,
        43,
        24
      ],
      [
        8,
        18,
        24,
        33
      ],
      [
        25,
        25,
        43,
        43
      ],
      [
        44,
        30,
        61,
        48
      ],
      [
        13,
        34,
        24,
        43
      ]
    ],
    "partitions": [
      [
        "x",
        25,
        18,
        33,
        [
          21,
          22,
          29,
          30
        ]
      ],
      [
        "z",
        24,
        25,
        43,
        [
          33,
          34
        ]
      ],
      [
        "x",
        43,
        30,
        43,
        [
          36,
          37
        ]
      ],
      [
        "z",
        33,
        13,
        24,
        [
          18,
          19
        ]
      ],
      [
        "x",
        25,
        34,
        43,
        [
          38,
          39
        ]
      ]
    ],
    "entry": [
      [
        33,
        6
      ],
      [
        34,
        6
      ]
    ],
    "posts": [
      [
        29,
        11
      ],
      [
        39,
        11
      ],
      [
        29,
        20
      ],
      [
        39,
        20
      ],
      [
        12,
        23
      ],
      [
        20,
        28
      ],
      [
        30,
        30
      ],
      [
        39,
        36
      ],
      [
        48,
        34
      ],
      [
        56,
        40
      ],
      [
        17,
        38
      ],
      [
        21,
        40
      ]
    ],
    "ridge": [
      [
        27,
        8,
        41,
        8
      ],
      [
        27,
        22,
        41,
        22
      ],
      [
        10,
        20,
        22,
        20
      ],
      [
        27,
        41,
        41,
        41
      ],
      [
        46,
        32,
        59,
        32
      ],
      [
        46,
        46,
        59,
        46
      ],
      [
        15,
        41,
        22,
        41
      ]
    ],
    "fixtures": [
      [
        28,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        39,
        16,
        "display-shelf",
        "pack5:087"
      ],
      [
        51,
        38,
        "arcane-display",
        "pack5:088"
      ],
      [
        15,
        26,
        "reading-bench",
        "pack4:059"
      ],
      [
        19,
        36,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        27,
        18,
        "unlit-lantern"
      ],
      [
        41,
        18,
        "unlit-lantern"
      ],
      [
        10,
        30,
        "unlit-lantern"
      ],
      [
        30,
        39,
        "unlit-lantern"
      ],
      [
        59,
        45,
        "unlit-lantern"
      ],
      [
        15,
        40,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "North sheltered sales nave",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 26,
          "z0": 7,
          "x1": 42,
          "z1": 23
        },
        "target": [
          34,
          15
        ]
      },
      {
        "name": "West display transept",
        "uses": [
          "display-shelves"
        ],
        "bounds": {
          "x0": 9,
          "z0": 19,
          "x1": 24,
          "z1": 32
        },
        "target": [
          16,
          28
        ]
      },
      {
        "name": "East arcane reliquary",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 44,
          "z0": 31,
          "x1": 60,
          "z1": 47
        },
        "target": [
          53,
          42
        ]
      },
      {
        "name": "Southwest reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 14,
          "z0": 34,
          "x1": 24,
          "z1": 42
        },
        "target": [
          18,
          41
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "north double door"
      ],
      [
        "sales-floor",
        "display-shelves",
        "west fork"
      ],
      [
        "sales-floor",
        "arcane-display",
        "central hall and east gate"
      ],
      [
        "display-shelves",
        "storage",
        "south gate"
      ]
    ],
    "signature": "An offset cruciform snow shelter with asymmetric western display and eastern reliquary wings, plus a tucked southwest reserve.",
    "windows": [
      [
        25,
        10
      ],
      [
        25,
        15
      ],
      [
        27,
        6
      ],
      [
        32,
        6
      ],
      [
        37,
        6
      ],
      [
        42,
        6
      ],
      [
        43,
        9
      ],
      [
        43,
        14
      ],
      [
        43,
        19
      ],
      [
        8,
        19
      ],
      [
        8,
        24
      ],
      [
        8,
        29
      ],
      [
        11,
        18
      ],
      [
        11,
        33
      ],
      [
        16,
        18
      ],
      [
        21,
        18
      ],
      [
        26,
        43
      ],
      [
        31,
        43
      ],
      [
        36,
        43
      ],
      [
        41,
        43
      ],
      [
        43,
        29
      ],
      [
        44,
        47
      ],
      [
        45,
        30
      ],
      [
        46,
        48
      ],
      [
        50,
        30
      ],
      [
        51,
        48
      ],
      [
        55,
        30
      ],
      [
        56,
        48
      ],
      [
        60,
        30
      ],
      [
        61,
        33
      ],
      [
        61,
        38
      ],
      [
        61,
        43
      ],
      [
        13,
        34
      ],
      [
        13,
        39
      ],
      [
        16,
        43
      ],
      [
        21,
        43
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "temperate",
    "size": "medium",
    "variation": 4,
    "title": "Willowstill Winding Dispensary",
    "extents": {
      "x": 72,
      "y": 10,
      "z": 65
    },
    "parts": [
      [
        7,
        8,
        34,
        19
      ],
      [
        7,
        20,
        20,
        37
      ],
      [
        21,
        28,
        47,
        37
      ],
      [
        37,
        38,
        47,
        53
      ],
      [
        48,
        42,
        61,
        53
      ]
    ],
    "partitions": [
      [
        "z",
        19,
        7,
        20,
        [
          13,
          14
        ]
      ],
      [
        "x",
        20,
        28,
        37,
        [
          32,
          33
        ]
      ],
      [
        "z",
        37,
        37,
        47,
        [
          41,
          42
        ]
      ],
      [
        "x",
        47,
        42,
        53,
        [
          47,
          48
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
        11,
        12
      ],
      [
        19,
        14
      ],
      [
        29,
        13
      ],
      [
        11,
        25
      ],
      [
        16,
        33
      ],
      [
        27,
        32
      ],
      [
        35,
        33
      ],
      [
        43,
        31
      ],
      [
        40,
        42
      ],
      [
        43,
        49
      ],
      [
        53,
        46
      ],
      [
        57,
        50
      ]
    ],
    "ridge": [
      [
        9,
        10,
        32,
        10
      ],
      [
        9,
        17,
        32,
        17
      ],
      [
        9,
        22,
        9,
        35
      ],
      [
        23,
        30,
        45,
        30
      ],
      [
        39,
        40,
        45,
        40
      ],
      [
        50,
        51,
        59,
        51
      ]
    ],
    "fixtures": [
      [
        12,
        14,
        "service-counter",
        "pack5:086"
      ],
      [
        29,
        16,
        "vial-display",
        "pack5:087"
      ],
      [
        30,
        34,
        "alchemy-workspace",
        "pack5:089"
      ],
      [
        15,
        28,
        "preparation-table",
        "pack4:059"
      ],
      [
        54,
        49,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        9,
        16,
        "unlit-lantern"
      ],
      [
        32,
        12,
        "unlit-lantern"
      ],
      [
        9,
        33,
        "unlit-lantern"
      ],
      [
        25,
        35,
        "unlit-lantern"
      ],
      [
        45,
        48,
        "unlit-lantern"
      ],
      [
        59,
        46,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Roadside dispensing hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 8,
          "z0": 9,
          "x1": 33,
          "z1": 18
        },
        "target": [
          23,
          13
        ]
      },
      {
        "name": "West preparation gallery",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 8,
          "z0": 20,
          "x1": 19,
          "z1": 36
        },
        "target": [
          14,
          30
        ]
      },
      {
        "name": "East still hall",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 21,
          "z0": 29,
          "x1": 46,
          "z1": 36
        },
        "target": [
          33,
          34
        ]
      },
      {
        "name": "End reserve",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 48,
          "z0": 43,
          "x1": 60,
          "z1": 52
        },
        "target": [
          55,
          47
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
        "alchemy-workspace",
        "south gallery and east bend"
      ],
      [
        "alchemy-workspace",
        "storage",
        "south bend and east reserve"
      ]
    ],
    "signature": "A winding stepped dispensing hall with long crosswise still wing and a second dogleg into a secluded southeast stockroom.",
    "windows": [
      [
        7,
        11
      ],
      [
        7,
        16
      ],
      [
        11,
        8
      ],
      [
        16,
        8
      ],
      [
        23,
        19
      ],
      [
        26,
        8
      ],
      [
        28,
        19
      ],
      [
        31,
        8
      ],
      [
        33,
        19
      ],
      [
        34,
        12
      ],
      [
        34,
        17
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
        7,
        31
      ],
      [
        7,
        36
      ],
      [
        9,
        37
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
        20,
        20
      ],
      [
        20,
        25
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
        37
      ],
      [
        31,
        28
      ],
      [
        34,
        37
      ],
      [
        36,
        28
      ],
      [
        41,
        28
      ],
      [
        46,
        28
      ],
      [
        47,
        31
      ],
      [
        47,
        36
      ],
      [
        37,
        41
      ],
      [
        37,
        46
      ],
      [
        37,
        51
      ],
      [
        41,
        53
      ],
      [
        46,
        53
      ],
      [
        47,
        41
      ],
      [
        49,
        42
      ],
      [
        51,
        53
      ],
      [
        54,
        42
      ],
      [
        56,
        53
      ],
      [
        59,
        42
      ],
      [
        61,
        43
      ],
      [
        61,
        48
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
export function getBuilderASession39(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
