// EN19 isolated original mountain architectures using unchanged EN18 full-deck compiler.
const SPECS=[
  {
    "category": "tailor",
    "biome": "mountain",
    "size": "small",
    "variation": 4,
    "title": "Slateweft Three-Spur Clothier",
    "extents": {
      "x": 41,
      "y": 10,
      "z": 39
    },
    "parts": [
      [
        14,
        3,
        25,
        15
      ],
      [
        4,
        15,
        34,
        23
      ],
      [
        4,
        23,
        14,
        33
      ],
      [
        25,
        23,
        34,
        34
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        14,
        25,
        [
          19,
          20
        ]
      ],
      [
        "z",
        23,
        4,
        14,
        [
          9,
          10
        ]
      ],
      [
        "z",
        23,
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
        19,
        3
      ],
      [
        20,
        3
      ]
    ],
    "posts": [
      [
        17,
        7
      ],
      [
        22,
        11
      ],
      [
        8,
        19
      ],
      [
        28,
        19
      ],
      [
        7,
        28
      ],
      [
        12,
        30
      ],
      [
        27,
        28
      ],
      [
        32,
        31
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        16,
        5,
        "service-counter",
        "pack5:086"
      ],
      [
        23,
        8,
        "garment-display",
        "pack5:087"
      ],
      [
        6,
        17,
        "garment-display",
        "pack5:087"
      ],
      [
        32,
        21,
        "cutting-table",
        "pack4:059"
      ],
      [
        6,
        25,
        "fitting-bench",
        "pack4:058"
      ],
      [
        12,
        31,
        "storage",
        "pack4:057"
      ],
      [
        32,
        26,
        "work-table",
        "pack4:059"
      ],
      [
        27,
        32,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        23,
        5,
        "unlit-lantern"
      ],
      [
        16,
        20,
        "unlit-lantern"
      ],
      [
        7,
        30,
        "unlit-lantern"
      ],
      [
        32,
        29,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Upper slate vestibule",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 15,
          "z0": 4,
          "x1": 24,
          "z1": 14
        },
        "target": [
          20,
          10
        ]
      },
      {
        "name": "Transverse cloth gallery",
        "uses": [
          "garment-display"
        ],
        "bounds": {
          "x0": 5,
          "z0": 16,
          "x1": 33,
          "z1": 22
        },
        "target": [
          20,
          19
        ]
      },
      {
        "name": "Western fitting spur",
        "uses": [
          "fitting-area"
        ],
        "bounds": {
          "x0": 5,
          "z0": 24,
          "x1": 13,
          "z1": 32
        },
        "target": [
          10,
          28
        ]
      },
      {
        "name": "Eastern stitching spur",
        "uses": [
          "workshop"
        ],
        "bounds": {
          "x0": 26,
          "z0": 24,
          "x1": 33,
          "z1": 33
        },
        "target": [
          29,
          29
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double entrance"
      ],
      [
        "sales-floor",
        "garment-display",
        "double portal"
      ],
      [
        "garment-display",
        "fitting-area",
        "double portal"
      ],
      [
        "garment-display",
        "workshop",
        "double portal"
      ]
    ],
    "signature": "A high narrow arrival spine meets a wide cloth gallery and two independent rear spurs, leaving the central southern terrace entirely open.",
    "windows": [
      [
        14,
        7
      ],
      [
        14,
        12
      ],
      [
        17,
        3
      ],
      [
        22,
        3
      ],
      [
        25,
        7
      ],
      [
        25,
        12
      ],
      [
        4,
        17
      ],
      [
        4,
        22
      ],
      [
        7,
        15
      ],
      [
        12,
        15
      ],
      [
        17,
        23
      ],
      [
        22,
        23
      ],
      [
        27,
        15
      ],
      [
        32,
        15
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
        4,
        27
      ],
      [
        4,
        32
      ],
      [
        7,
        33
      ],
      [
        12,
        33
      ],
      [
        14,
        27
      ],
      [
        14,
        32
      ],
      [
        25,
        27
      ],
      [
        25,
        32
      ],
      [
        27,
        34
      ],
      [
        32,
        34
      ],
      [
        34,
        27
      ],
      [
        34,
        32
      ]
    ]
  },
  {
    "category": "butcher",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Cragpantry Stepped Provision Hall",
    "extents": {
      "x": 62,
      "y": 10,
      "z": 53
    },
    "parts": [
      [
        4,
        4,
        24,
        21
      ],
      [
        24,
        12,
        39,
        21
      ],
      [
        39,
        4,
        54,
        21
      ],
      [
        39,
        21,
        54,
        36
      ],
      [
        25,
        30,
        39,
        45
      ],
      [
        12,
        36,
        25,
        45
      ]
    ],
    "partitions": [
      [
        "x",
        24,
        12,
        21,
        [
          16,
          17
        ]
      ],
      [
        "x",
        39,
        12,
        21,
        [
          16,
          17
        ]
      ],
      [
        "z",
        21,
        39,
        54,
        [
          46,
          47
        ]
      ],
      [
        "x",
        39,
        30,
        36,
        [
          32,
          33
        ]
      ],
      [
        "x",
        25,
        36,
        45,
        [
          40,
          41
        ]
      ]
    ],
    "entry": [
      [
        13,
        4
      ],
      [
        14,
        4
      ]
    ],
    "posts": [
      [
        8,
        8
      ],
      [
        19,
        9
      ],
      [
        10,
        17
      ],
      [
        20,
        17
      ],
      [
        30,
        15
      ],
      [
        34,
        18
      ],
      [
        43,
        8
      ],
      [
        50,
        17
      ],
      [
        43,
        26
      ],
      [
        50,
        31
      ],
      [
        29,
        34
      ],
      [
        35,
        40
      ],
      [
        16,
        40
      ],
      [
        21,
        42
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        6,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        21,
        6,
        "provisions-display",
        "pack5:087"
      ],
      [
        8,
        19,
        "provisions-display",
        "pack5:087"
      ],
      [
        30,
        19,
        "service-bench",
        "pack4:058"
      ],
      [
        42,
        6,
        "cutting-table",
        "pack4:059"
      ],
      [
        52,
        11,
        "preparation-table",
        "pack4:059"
      ],
      [
        41,
        24,
        "cold-storage",
        "pack4:057"
      ],
      [
        52,
        34,
        "storage",
        "pack4:057"
      ],
      [
        28,
        32,
        "storage",
        "pack4:057"
      ],
      [
        34,
        43,
        "preparation-table",
        "pack4:059"
      ],
      [
        14,
        38,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        17,
        7,
        "unlit-lantern"
      ],
      [
        28,
        14,
        "unlit-lantern"
      ],
      [
        47,
        9,
        "unlit-lantern"
      ],
      [
        51,
        28,
        "unlit-lantern"
      ],
      [
        30,
        39,
        "unlit-lantern"
      ],
      [
        17,
        43,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "West alpine sales hall",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 5,
          "x1": 23,
          "z1": 20
        },
        "target": [
          15,
          13
        ]
      },
      {
        "name": "Long weighing passage",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 25,
          "z0": 13,
          "x1": 38,
          "z1": 20
        },
        "target": [
          32,
          17
        ]
      },
      {
        "name": "Eastern cutting hall",
        "uses": [
          "butcher-workspace"
        ],
        "bounds": {
          "x0": 40,
          "z0": 5,
          "x1": 53,
          "z1": 20
        },
        "target": [
          47,
          13
        ]
      },
      {
        "name": "Downhill cold hall",
        "uses": [
          "cold-storage"
        ],
        "bounds": {
          "x0": 40,
          "z0": 22,
          "x1": 53,
          "z1": 35
        },
        "target": [
          47,
          29
        ]
      },
      {
        "name": "South stepped stockroom",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 26,
          "z0": 31,
          "x1": 38,
          "z1": 44
        },
        "target": [
          32,
          39
        ]
      },
      {
        "name": "West rear packing bay",
        "uses": [
          "preparation"
        ],
        "bounds": {
          "x0": 13,
          "z0": 37,
          "x1": 24,
          "z1": 44
        },
        "target": [
          19,
          41
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double entrance"
      ],
      [
        "sales-floor",
        "public-circulation",
        "double portal"
      ],
      [
        "public-circulation",
        "butcher-workspace",
        "double portal"
      ],
      [
        "butcher-workspace",
        "cold-storage",
        "double portal"
      ],
      [
        "cold-storage",
        "storage",
        "double portal"
      ],
      [
        "storage",
        "preparation",
        "double portal"
      ]
    ],
    "signature": "A mountain provision hall has a broad western sales chamber and a suspended-looking narrow weighing passage, followed by a deep stepped return sequence of three stock and preparation rooms around a large open recess.",
    "windows": [
      [
        4,
        7
      ],
      [
        4,
        12
      ],
      [
        4,
        17
      ],
      [
        7,
        4
      ],
      [
        7,
        21
      ],
      [
        12,
        21
      ],
      [
        17,
        4
      ],
      [
        17,
        21
      ],
      [
        22,
        4
      ],
      [
        22,
        21
      ],
      [
        24,
        7
      ],
      [
        27,
        12
      ],
      [
        27,
        21
      ],
      [
        32,
        12
      ],
      [
        32,
        21
      ],
      [
        37,
        12
      ],
      [
        37,
        21
      ],
      [
        39,
        7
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
        7
      ],
      [
        54,
        12
      ],
      [
        54,
        17
      ],
      [
        39,
        22
      ],
      [
        39,
        27
      ],
      [
        42,
        36
      ],
      [
        47,
        36
      ],
      [
        52,
        36
      ],
      [
        54,
        22
      ],
      [
        54,
        27
      ],
      [
        54,
        32
      ],
      [
        25,
        32
      ],
      [
        27,
        30
      ],
      [
        27,
        45
      ],
      [
        32,
        30
      ],
      [
        32,
        45
      ],
      [
        37,
        30
      ],
      [
        37,
        45
      ],
      [
        39,
        37
      ],
      [
        39,
        42
      ],
      [
        12,
        37
      ],
      [
        12,
        42
      ],
      [
        17,
        36
      ],
      [
        17,
        45
      ],
      [
        22,
        36
      ],
      [
        22,
        45
      ]
    ]
  }
];
const SCHEMA='mythwrought.building-pool.roadmap-2.v1';
const M={foundation:'pack1:002',floor:'pack2:013',wall:'pack2:013',window:'pack4:030',decor:'pack4:035',door:'pack2:020'};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,z)=>[x,y,z].join(','),xz=(x,z)=>[x,z].join(',');
function build(s){
 const mask=new Set(),cells=new Map(),openings=[];
 const put=(x,y,z,kind,material,role)=>{const k=key(x,y,z);if(cells.has(k)||![x,y,z].every(Number.isInteger)||x<0||y<0||z<0||x>=s.extents.x||y>=s.extents.y||z>=s.extents.z)throw Error('invalid source cell '+k);cells.set(k,{x,y,z,kind,material,...(role?{role}:{})});};
 for(const [a,b,c,d] of s.parts)for(let x=a;x<=c;x++)for(let z=b;z<=d;z++)mask.add(xz(x,z));
 const inside=(x,z)=>mask.has(xz(x,z));
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
 for(const k of mask){const [x,z]=k.split(',').map(Number);put(x,0,z,'foundation',M.foundation);put(x,1,z,'floor',M.floor);if(dirs.some(([dx,dz])=>!inside(x+dx,z+dz)))for(let y=2;y<=5;y++)put(x,y,z,'wall',M.wall,'exterior');put(x,6,z,'roof',M.floor,'full oak deck');put(x,7,z,'roof',roof,'deck-backed roof covering');}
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
 return {schema:SCHEMA,id:['r2',s.category,s.biome,s.size,String(s.variation).padStart(2,'0')].join(':'),category:s.category,biome:s.biome,size:s.size,variation:s.variation,title:s.title,extents:s.extents,status:'authored-candidate',isolated:true,worldPlaced:false,numericIdsAssigned:false,creatorApproval:false,worldRegistration:false,architecturalSignature:s.signature,roof:{form:'full oak deck with one layer of physical roof covering; interior span unqualified',biomeSpecific:true},rooms:s.rooms.map(({target,...room})=>room),routeTargets:s.rooms.map(({name,target:[x,z]})=>({name,x,z})),circulation:s.links.map(([from,to,via])=>({from,to,via})),features:s.rooms.flatMap(r=>r.uses),openings,voxels,sourceSupportAudits:s.posts.map(([x,z])=>({x,z,roofElevation:6})),unresolvedDependencies:refs.map(ref=>({ref,issue:'Original physical family variant, orientation, occupied offsets, collision, support, structural span, mounting, WebGL2 and integration are unqualified'}))};
}










export function getEn19Buildings(){return SPECS.map(build);}
