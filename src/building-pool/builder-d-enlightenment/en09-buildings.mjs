// EN09 original small regional shops with full-deck source architecture.
const SPECS=[
  {
    "category": "tailor",
    "biome": "enchanted-forest",
    "size": "small",
    "variation": 1,
    "title": "Mossstitch Bent-Bough Clothiers",
    "extents": {
      "x": 33,
      "y": 10,
      "z": 35
    },
    "parts": [
      [
        3,
        3,
        20,
        11
      ],
      [
        15,
        10,
        28,
        20
      ],
      [
        6,
        18,
        19,
        30
      ]
    ],
    "partitions": [
      [
        "x",
        20,
        10,
        11,
        [
          10,
          11
        ]
      ],
      [
        "z",
        20,
        15,
        19,
        [
          17,
          18
        ]
      ]
    ],
    "entry": [
      [
        10,
        3
      ],
      [
        11,
        3
      ]
    ],
    "windows": [
      [
        6,
        3
      ],
      [
        17,
        3
      ],
      [
        3,
        7
      ],
      [
        20,
        6
      ],
      [
        28,
        13
      ],
      [
        28,
        18
      ],
      [
        23,
        20
      ],
      [
        6,
        21
      ],
      [
        6,
        27
      ],
      [
        19,
        26
      ],
      [
        9,
        30
      ],
      [
        16,
        30
      ]
    ],
    "posts": [
      [
        6,
        6
      ],
      [
        17,
        7
      ],
      [
        23,
        13
      ],
      [
        26,
        17
      ],
      [
        9,
        22
      ],
      [
        15,
        27
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        8,
        "service-counter",
        "pack5:086"
      ],
      [
        14,
        6,
        "garment-display",
        "pack5:087"
      ],
      [
        23,
        16,
        "cutting-table",
        "pack4:059"
      ],
      [
        10,
        25,
        "loom-table",
        "pack4:059"
      ],
      [
        16,
        28,
        "cloth-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        12,
        7,
        "unlit-lantern"
      ],
      [
        12,
        24,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Boughside garment salon",
        "uses": [
          "sales-floor",
          "service-counter",
          "garment-display"
        ],
        "bounds": {
          "x0": 4,
          "x1": 19,
          "z0": 4,
          "z1": 9
        },
        "target": [
          11,
          6
        ]
      },
      {
        "name": "Offset fitting and cutting wing",
        "uses": [
          "fitting-area",
          "cutting"
        ],
        "bounds": {
          "x0": 21,
          "x1": 27,
          "z0": 11,
          "z1": 19
        },
        "target": [
          24,
          14
        ]
      },
      {
        "name": "Rear loom and cloth stock hall",
        "uses": [
          "weaving",
          "storage"
        ],
        "bounds": {
          "x0": 7,
          "x1": 18,
          "z0": 21,
          "z1": 29
        },
        "target": [
          13,
          26
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double doorway"
      ],
      [
        "sales-floor",
        "cutting",
        "east double opening"
      ],
      [
        "cutting",
        "weaving",
        "rear double opening"
      ]
    ],
    "signature": "Bent three-mass woodland clothier with a broad entry salon, sideways cutting wing and independent rear loom pavilion; open recess on west side."
  },
  {
    "category": "jeweler",
    "biome": "mountain",
    "size": "small",
    "variation": 4,
    "title": "Quartzgate Twin-Arm Assay House",
    "extents": {
      "x": 36,
      "y": 10,
      "z": 34
    },
    "parts": [
      [
        4,
        3,
        31,
        11
      ],
      [
        4,
        11,
        12,
        26
      ],
      [
        23,
        11,
        31,
        20
      ],
      [
        9,
        22,
        20,
        29
      ]
    ],
    "partitions": [
      [
        "z",
        11,
        4,
        12,
        [
          8,
          9
        ]
      ],
      [
        "z",
        11,
        23,
        31,
        [
          26,
          27
        ]
      ],
      [
        "x",
        12,
        22,
        26,
        [
          24,
          25
        ]
      ]
    ],
    "entry": [
      [
        17,
        3
      ],
      [
        18,
        3
      ]
    ],
    "windows": [
      [
        7,
        3
      ],
      [
        14,
        3
      ],
      [
        24,
        3
      ],
      [
        29,
        3
      ],
      [
        4,
        7
      ],
      [
        31,
        7
      ],
      [
        4,
        16
      ],
      [
        4,
        23
      ],
      [
        12,
        17
      ],
      [
        31,
        15
      ],
      [
        23,
        16
      ],
      [
        26,
        20
      ],
      [
        9,
        28
      ],
      [
        20,
        25
      ],
      [
        13,
        29
      ],
      [
        17,
        29
      ]
    ],
    "posts": [
      [
        7,
        6
      ],
      [
        14,
        8
      ],
      [
        26,
        6
      ],
      [
        8,
        16
      ],
      [
        27,
        16
      ],
      [
        15,
        25
      ],
      [
        18,
        27
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        10,
        7,
        "service-counter",
        "pack5:086"
      ],
      [
        21,
        7,
        "jewelry-display",
        "pack5:087"
      ],
      [
        7,
        20,
        "assay-table",
        "pack4:059"
      ],
      [
        28,
        18,
        "appraisal-table",
        "pack4:059"
      ],
      [
        14,
        27,
        "secure-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        18,
        7,
        "unlit-lantern"
      ],
      [
        16,
        24,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Quartz display and trading gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 5,
          "x1": 30,
          "z0": 4,
          "z1": 10
        },
        "target": [
          17,
          7
        ]
      },
      {
        "name": "West assay workroom",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 5,
          "x1": 11,
          "z0": 12,
          "z1": 25
        },
        "target": [
          8,
          19
        ]
      },
      {
        "name": "East appraisal chamber",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 24,
          "x1": 30,
          "z0": 12,
          "z1": 19
        },
        "target": [
          27,
          14
        ]
      },
      {
        "name": "Offset secured stock chamber",
        "uses": [
          "secure-storage"
        ],
        "bounds": {
          "x0": 13,
          "x1": 19,
          "z0": 23,
          "z1": 28
        },
        "target": [
          16,
          26
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front double doorway"
      ],
      [
        "sales-floor",
        "secure-workroom",
        "west double portal"
      ],
      [
        "sales-floor",
        "appraisal",
        "east double portal"
      ],
      [
        "secure-workroom",
        "secure-storage",
        "rear double portal"
      ]
    ],
    "signature": "Broad trading hall with unequal separated assay and appraisal arms and a rear offset secure chamber enclosing a deep exterior recess."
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







export function getEn09Buildings(){return SPECS.map(build);}
