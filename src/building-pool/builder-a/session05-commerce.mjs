// Builder A S05 coordinate-authored commercial source; unchanged S04 compiler body.
const SPECS=[
  {
    "category": "tailor",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Mirageweave Lanterncourt Drapers",
    "extents": {
      "x": 65,
      "y": 10,
      "z": 39
    },
    "parts": [
      [
        3,
        14,
        15,
        27
      ],
      [
        16,
        7,
        29,
        30
      ],
      [
        30,
        17,
        43,
        30
      ],
      [
        44,
        3,
        58,
        32
      ],
      [
        15,
        18,
        16,
        23
      ],
      [
        29,
        20,
        30,
        25
      ],
      [
        43,
        21,
        44,
        26
      ]
    ],
    "partitions": [
      [
        "x",
        15,
        18,
        23,
        [
          20,
          21
        ]
      ],
      [
        "x",
        29,
        20,
        25,
        [
          22,
          23
        ]
      ],
      [
        "x",
        43,
        21,
        26,
        [
          23,
          24
        ]
      ],
      [
        "z",
        15,
        17,
        28,
        [
          22,
          23
        ]
      ],
      [
        "z",
        15,
        45,
        57,
        [
          50,
          51
        ]
      ]
    ],
    "entry": [
      [
        3,
        20
      ],
      [
        3,
        21
      ]
    ],
    "windows": [
      [
        3,
        16
      ],
      [
        3,
        25
      ],
      [
        8,
        14
      ],
      [
        9,
        27
      ],
      [
        16,
        10
      ],
      [
        24,
        7
      ],
      [
        29,
        11
      ],
      [
        18,
        30
      ],
      [
        26,
        30
      ],
      [
        34,
        17
      ],
      [
        38,
        30
      ],
      [
        44,
        8
      ],
      [
        52,
        3
      ],
      [
        58,
        11
      ],
      [
        58,
        25
      ],
      [
        51,
        32
      ]
    ],
    "posts": [
      [
        7,
        17
      ],
      [
        11,
        24
      ],
      [
        19,
        11
      ],
      [
        26,
        26
      ],
      [
        34,
        22
      ],
      [
        39,
        27
      ],
      [
        48,
        9
      ],
      [
        55,
        12
      ],
      [
        47,
        22
      ],
      [
        55,
        29
      ]
    ],
    "ridge": [
      [
        6,
        18,
        12,
        18
      ],
      [
        20,
        10,
        20,
        26
      ],
      [
        33,
        26,
        41,
        26
      ],
      [
        52,
        6,
        52,
        29
      ]
    ],
    "fixtures": [
      [
        8,
        19,
        "garment-display",
        "pack5:087"
      ],
      [
        10,
        23,
        "service-counter",
        "pack5:086"
      ],
      [
        19,
        12,
        "fitting-bench",
        "pack4:058"
      ],
      [
        26,
        19,
        "fabric-stock",
        "pack4:057"
      ],
      [
        34,
        24,
        "cutting-table",
        "pack4:059"
      ],
      [
        47,
        11,
        "dye-preparation-table",
        "pack4:059"
      ],
      [
        54,
        24,
        "finishing-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        6,
        24,
        "unlit-lantern"
      ],
      [
        47,
        28,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Western garment gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 4,
          "x1": 14,
          "z0": 15,
          "z1": 26
        },
        "target": [
          9,
          21
        ]
      },
      {
        "name": "Private north fitting gallery",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 17,
          "x1": 28,
          "z0": 8,
          "z1": 14
        },
        "target": [
          23,
          12
        ]
      },
      {
        "name": "Fabric sorting gallery",
        "uses": [
          "fabric-stock"
        ],
        "bounds": {
          "x0": 17,
          "x1": 28,
          "z0": 16,
          "z1": 29
        },
        "target": [
          22,
          24
        ]
      },
      {
        "name": "Covered cutting link",
        "uses": [
          "cutting"
        ],
        "bounds": {
          "x0": 30,
          "x1": 42,
          "z0": 18,
          "z1": 29
        },
        "target": [
          36,
          22
        ]
      },
      {
        "name": "North dye preparation",
        "uses": [
          "dye-preparation"
        ],
        "bounds": {
          "x0": 45,
          "x1": 57,
          "z0": 4,
          "z1": 14
        },
        "target": [
          50,
          10
        ]
      },
      {
        "name": "East finishing gallery",
        "uses": [
          "finishing"
        ],
        "bounds": {
          "x0": 45,
          "x1": 57,
          "z0": 16,
          "z1": 31
        },
        "target": [
          51,
          26
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "west doors"
      ],
      [
        "sales-floor",
        "fabric-stock",
        "western partition"
      ],
      [
        "fabric-stock",
        "fitting-area",
        "north screened doors"
      ],
      [
        "fabric-stock",
        "cutting",
        "central passage"
      ],
      [
        "cutting",
        "finishing",
        "east passage"
      ],
      [
        "finishing",
        "dye-preparation",
        "separate north room"
      ]
    ],
    "signature": "Long transverse trade gallery with unequal perpendicular dye and fitting wings, narrow sheltered links and separately screened preparation rooms."
  },
  {
    "category": "jeweler",
    "biome": "snow",
    "size": "small",
    "variation": 3,
    "title": "Frostspindle Three-Crown Jewelhouse",
    "extents": {
      "x": 34,
      "y": 10,
      "z": 38
    },
    "parts": [
      [
        11,
        2,
        21,
        9
      ],
      [
        3,
        10,
        29,
        19
      ],
      [
        10,
        20,
        23,
        26
      ],
      [
        17,
        27,
        31,
        35
      ],
      [
        11,
        9,
        21,
        10
      ],
      [
        10,
        19,
        23,
        20
      ],
      [
        17,
        26,
        23,
        27
      ]
    ],
    "partitions": [
      [
        "z",
        9,
        11,
        21,
        [
          15,
          16
        ]
      ],
      [
        "x",
        12,
        11,
        18,
        [
          14,
          15
        ]
      ],
      [
        "z",
        19,
        10,
        23,
        [
          18,
          19
        ]
      ],
      [
        "z",
        26,
        17,
        23,
        [
          19,
          20
        ]
      ]
    ],
    "entry": [
      [
        15,
        2
      ],
      [
        16,
        2
      ]
    ],
    "windows": [
      [
        12,
        2
      ],
      [
        20,
        2
      ],
      [
        11,
        6
      ],
      [
        21,
        6
      ],
      [
        3,
        15
      ],
      [
        29,
        15
      ],
      [
        6,
        19
      ],
      [
        27,
        19
      ],
      [
        10,
        23
      ],
      [
        23,
        23
      ],
      [
        17,
        31
      ],
      [
        31,
        31
      ],
      [
        21,
        35
      ],
      [
        28,
        35
      ]
    ],
    "posts": [
      [
        13,
        5
      ],
      [
        19,
        7
      ],
      [
        6,
        13
      ],
      [
        25,
        13
      ],
      [
        15,
        17
      ],
      [
        12,
        23
      ],
      [
        22,
        30
      ],
      [
        28,
        33
      ]
    ],
    "ridge": [
      [
        15,
        4,
        15,
        7
      ],
      [
        5,
        16,
        27,
        16
      ],
      [
        14,
        22,
        20,
        22
      ],
      [
        20,
        32,
        28,
        32
      ]
    ],
    "fixtures": [
      [
        14,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        7,
        12,
        "jewelry-display",
        "pack5:087"
      ],
      [
        8,
        17,
        "jewelry-display",
        "pack5:087"
      ],
      [
        22,
        14,
        "inspection-table",
        "pack4:059"
      ],
      [
        15,
        24,
        "secure-worktable",
        "pack4:059"
      ],
      [
        26,
        31,
        "secure-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        18,
        5,
        "unlit-lantern"
      ],
      [
        21,
        34,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Winter retail vestibule",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 12,
          "x1": 20,
          "z0": 3,
          "z1": 8
        },
        "target": [
          16,
          6
        ]
      },
      {
        "name": "West jewel display",
        "uses": [
          "jewelry-display"
        ],
        "bounds": {
          "x0": 4,
          "x1": 11,
          "z0": 11,
          "z1": 18
        },
        "target": [
          8,
          14
        ]
      },
      {
        "name": "East appraisal gallery",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 13,
          "x1": 28,
          "z0": 11,
          "z1": 18
        },
        "target": [
          21,
          15
        ]
      },
      {
        "name": "Guarded workshop",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 11,
          "x1": 22,
          "z0": 20,
          "z1": 25
        },
        "target": [
          18,
          23
        ]
      },
      {
        "name": "Offset rear strongroom",
        "uses": [
          "secure-storage"
        ],
        "bounds": {
          "x0": 18,
          "x1": 30,
          "z0": 28,
          "z1": 34
        },
        "target": [
          25,
          30
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front twin doors"
      ],
      [
        "sales-floor",
        "appraisal",
        "vestibule partition"
      ],
      [
        "appraisal",
        "jewelry-display",
        "west partition"
      ],
      [
        "appraisal",
        "secure-workroom",
        "guarded neck"
      ],
      [
        "secure-workroom",
        "secure-storage",
        "rear double doors"
      ]
    ],
    "signature": "Tall narrow entrance neck opens into a transverse showroom and offset deep secure wing with staggered roof crowns."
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
export function getBuilderASession05(){return SPECS.map(build);}
