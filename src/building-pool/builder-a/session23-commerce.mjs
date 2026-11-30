import {repairRoof} from './session09-roof-repairs.mjs';
// S23 isolated original 2A commercial source.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "mountain",
    "size": "small",
    "variation": 1,
    "title": "Flintstar Crooked Lantern Curios",
    "extents": {
      "x": 38,
      "y": 10,
      "z": 35
    },
    "parts": [
      [
        3,
        4,
        18,
        20
      ],
      [
        19,
        11,
        25,
        16
      ],
      [
        26,
        7,
        34,
        27
      ],
      [
        10,
        21,
        15,
        26
      ],
      [
        5,
        27,
        20,
        32
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        11,
        16,
        [
          13,
          14
        ]
      ],
      [
        "x",
        26,
        11,
        16,
        [
          13,
          14
        ]
      ],
      [
        "z",
        20,
        10,
        15,
        [
          12,
          13
        ]
      ],
      [
        "z",
        27,
        10,
        15,
        [
          12,
          13
        ]
      ]
    ],
    "entry": [
      [
        3,
        10
      ],
      [
        3,
        11
      ]
    ],
    "posts": [
      [
        7,
        8
      ],
      [
        15,
        16
      ],
      [
        29,
        11
      ],
      [
        31,
        23
      ],
      [
        9,
        29
      ],
      [
        16,
        29
      ]
    ],
    "ridge": [
      [
        5,
        6,
        16,
        6
      ],
      [
        28,
        9,
        32,
        9
      ],
      [
        7,
        30,
        18,
        30
      ]
    ],
    "fixtures": [
      [
        8,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        13,
        13,
        "arcane-display",
        "pack5:087"
      ],
      [
        30,
        17,
        "arcane-display",
        "pack5:087"
      ],
      [
        8,
        30,
        "stock-crate",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        11,
        7,
        "unlit-lantern"
      ],
      [
        29,
        21,
        "unlit-lantern"
      ],
      [
        17,
        30,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Western curio counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 4,
          "x1": 17,
          "z0": 5,
          "z1": 19
        },
        "target": [
          10,
          15
        ]
      },
      {
        "name": "Narrow eastern arcane gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 27,
          "x1": 33,
          "z0": 8,
          "z1": 26
        },
        "target": [
          30,
          19
        ]
      },
      {
        "name": "Rear locked-inventory chamber",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 6,
          "x1": 19,
          "z0": 28,
          "z1": 31
        },
        "target": [
          12,
          30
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
        "arcane-display",
        "east neck"
      ],
      [
        "sales-floor",
        "storage",
        "south neck"
      ]
    ],
    "signature": "Three compact offset stone halls form an irregular hooked curio shop with an eastern display spine and rear inventory branch.",
    "windows": [
      [
        3,
        7
      ],
      [
        3,
        17
      ],
      [
        7,
        4
      ],
      [
        7,
        20
      ],
      [
        12,
        4
      ],
      [
        17,
        4
      ],
      [
        17,
        20
      ],
      [
        18,
        7
      ],
      [
        18,
        17
      ],
      [
        22,
        11
      ],
      [
        22,
        16
      ],
      [
        26,
        17
      ],
      [
        26,
        22
      ],
      [
        27,
        7
      ],
      [
        27,
        27
      ],
      [
        32,
        7
      ],
      [
        32,
        27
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
        34,
        22
      ],
      [
        10,
        22
      ],
      [
        15,
        22
      ],
      [
        7,
        27
      ],
      [
        7,
        32
      ],
      [
        12,
        32
      ],
      [
        17,
        27
      ],
      [
        17,
        32
      ]
    ]
  },
  {
    "category": "pet-shop",
    "biome": "temperate",
    "size": "medium",
    "variation": 4,
    "title": "Fernpaw Twin-Garden Companion Emporium",
    "extents": {
      "x": 63,
      "y": 10,
      "z": 51
    },
    "parts": [
      [
        6,
        6,
        26,
        21
      ],
      [
        27,
        13,
        36,
        19
      ],
      [
        37,
        5,
        56,
        30
      ],
      [
        43,
        31,
        49,
        36
      ],
      [
        25,
        37,
        53,
        46
      ],
      [
        16,
        22,
        22,
        30
      ],
      [
        5,
        31,
        22,
        39
      ]
    ],
    "partitions": [
      [
        "x",
        26,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "x",
        37,
        13,
        19,
        [
          15,
          16
        ]
      ],
      [
        "z",
        30,
        43,
        49,
        [
          45,
          46
        ]
      ],
      [
        "z",
        37,
        43,
        49,
        [
          45,
          46
        ]
      ],
      [
        "z",
        21,
        16,
        22,
        [
          18,
          19
        ]
      ],
      [
        "z",
        31,
        16,
        22,
        [
          18,
          19
        ]
      ]
    ],
    "entry": [
      [
        6,
        12
      ],
      [
        6,
        13
      ]
    ],
    "posts": [
      [
        10,
        10
      ],
      [
        22,
        10
      ],
      [
        10,
        17
      ],
      [
        22,
        17
      ],
      [
        41,
        9
      ],
      [
        52,
        9
      ],
      [
        41,
        25
      ],
      [
        52,
        25
      ],
      [
        29,
        41
      ],
      [
        39,
        41
      ],
      [
        49,
        41
      ],
      [
        9,
        35
      ]
    ],
    "ridge": [
      [
        8,
        8,
        24,
        8
      ],
      [
        8,
        19,
        24,
        19
      ],
      [
        39,
        7,
        54,
        7
      ],
      [
        39,
        28,
        54,
        28
      ],
      [
        27,
        39,
        51,
        39
      ],
      [
        7,
        33,
        20,
        33
      ]
    ],
    "fixtures": [
      [
        12,
        13,
        "service-counter",
        "pack5:086"
      ],
      [
        20,
        15,
        "animal-supply-display",
        "pack5:087"
      ],
      [
        43,
        15,
        "empty-animal-display",
        "pack5:087"
      ],
      [
        50,
        21,
        "public-bench",
        "pack4:058"
      ],
      [
        32,
        43,
        "stock-crate",
        "pack4:057"
      ],
      [
        46,
        43,
        "worktable",
        "pack4:059"
      ],
      [
        12,
        35,
        "animal-supply-display",
        "pack5:087"
      ]
    ],
    "decor": [
      [
        16,
        10,
        "unlit-lantern"
      ],
      [
        46,
        11,
        "unlit-lantern"
      ],
      [
        38,
        43,
        "unlit-lantern"
      ],
      [
        15,
        36,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front companion supplies",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 7,
          "x1": 25,
          "z0": 7,
          "z1": 20
        },
        "target": [
          16,
          14
        ]
      },
      {
        "name": "Empty exhibit gallery",
        "uses": [
          "empty-animal-display"
        ],
        "bounds": {
          "x0": 38,
          "x1": 55,
          "z0": 6,
          "z1": 29
        },
        "target": [
          47,
          19
        ]
      },
      {
        "name": "Rear supply and care stockroom",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 26,
          "x1": 52,
          "z0": 38,
          "z1": 45
        },
        "target": [
          41,
          42
        ]
      },
      {
        "name": "Garden-side consultation gallery",
        "uses": [
          "consultation"
        ],
        "bounds": {
          "x0": 6,
          "x1": 21,
          "z0": 32,
          "z1": 38
        },
        "target": [
          16,
          35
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
        "empty-animal-display",
        "east neck"
      ],
      [
        "empty-animal-display",
        "storage",
        "south neck"
      ],
      [
        "sales-floor",
        "consultation",
        "southwest neck"
      ]
    ],
    "signature": "Offset companion-supply halls around two exterior garden pockets, empty display galleries and a rear stockroom; no animals or runtime behavior.",
    "windows": [
      [
        6,
        7
      ],
      [
        6,
        17
      ],
      [
        7,
        6
      ],
      [
        7,
        21
      ],
      [
        12,
        6
      ],
      [
        12,
        21
      ],
      [
        17,
        6
      ],
      [
        22,
        6
      ],
      [
        26,
        7
      ],
      [
        26,
        12
      ],
      [
        27,
        13
      ],
      [
        27,
        19
      ],
      [
        32,
        13
      ],
      [
        32,
        19
      ],
      [
        37,
        7
      ],
      [
        37,
        12
      ],
      [
        37,
        22
      ],
      [
        37,
        27
      ],
      [
        42,
        5
      ],
      [
        42,
        30
      ],
      [
        47,
        5
      ],
      [
        52,
        5
      ],
      [
        52,
        30
      ],
      [
        56,
        7
      ],
      [
        56,
        12
      ],
      [
        56,
        17
      ],
      [
        56,
        22
      ],
      [
        56,
        27
      ],
      [
        43,
        32
      ],
      [
        49,
        32
      ],
      [
        25,
        42
      ],
      [
        27,
        37
      ],
      [
        27,
        46
      ],
      [
        32,
        37
      ],
      [
        32,
        46
      ],
      [
        37,
        37
      ],
      [
        37,
        46
      ],
      [
        42,
        37
      ],
      [
        42,
        46
      ],
      [
        47,
        46
      ],
      [
        52,
        37
      ],
      [
        52,
        46
      ],
      [
        53,
        42
      ],
      [
        16,
        22
      ],
      [
        16,
        27
      ],
      [
        22,
        22
      ],
      [
        22,
        27
      ],
      [
        5,
        32
      ],
      [
        5,
        37
      ],
      [
        7,
        31
      ],
      [
        7,
        39
      ],
      [
        12,
        31
      ],
      [
        12,
        39
      ],
      [
        17,
        39
      ],
      [
        22,
        32
      ],
      [
        22,
        37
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





export function getBuilderASession23(){return SPECS.map(s=>{const {repair,...bp}=repairRoof(build(s));return bp;});}
