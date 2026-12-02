// Builder A S03; inherited S02 coordinate compiler preserved verbatim; historic module untouched.
const SPECS=[
  {
    "category": "jeweler",
    "biome": "desert",
    "size": "medium",
    "variation": 3,
    "title": "Ambergate Split-Vault Goldsmiths",
    "extents": {
      "x": 49,
      "y": 10,
      "z": 42
    },
    "parts": [
      [
        3,
        2,
        44,
        14
      ],
      [
        3,
        15,
        15,
        37
      ],
      [
        16,
        19,
        32,
        28
      ],
      [
        33,
        15,
        44,
        32
      ]
    ],
    "partitions": [
      [
        "z",
        14,
        3,
        44,
        [
          9,
          10,
          38,
          39
        ]
      ],
      [
        "x",
        15,
        19,
        28,
        [
          23,
          24
        ]
      ],
      [
        "x",
        33,
        19,
        28,
        [
          23,
          24
        ]
      ],
      [
        "z",
        27,
        4,
        14,
        [
          9,
          10
        ]
      ]
    ],
    "entry": [
      [
        23,
        2
      ],
      [
        24,
        2
      ]
    ],
    "windows": [
      [
        6,
        2
      ],
      [
        17,
        2
      ],
      [
        32,
        2
      ],
      [
        42,
        2
      ],
      [
        3,
        9
      ],
      [
        44,
        9
      ],
      [
        3,
        22
      ],
      [
        3,
        33
      ],
      [
        44,
        23
      ],
      [
        40,
        32
      ],
      [
        8,
        37
      ],
      [
        21,
        19
      ],
      [
        26,
        28
      ]
    ],
    "posts": [
      [
        11,
        8
      ],
      [
        30,
        7
      ],
      [
        39,
        10
      ],
      [
        7,
        20
      ],
      [
        11,
        33
      ],
      [
        23,
        24
      ],
      [
        38,
        20
      ],
      [
        41,
        28
      ]
    ],
    "ridge": [
      [
        8,
        7,
        39,
        7
      ],
      [
        9,
        17,
        9,
        34
      ],
      [
        38,
        18,
        38,
        29
      ],
      [
        19,
        23,
        29,
        23
      ]
    ],
    "fixtures": [
      [
        7,
        6,
        "jewelry-display",
        "pack5:087"
      ],
      [
        16,
        6,
        "jewelry-display",
        "pack5:087"
      ],
      [
        33,
        6,
        "service-counter",
        "pack5:086"
      ],
      [
        6,
        18,
        "gem-workbench",
        "pack4:059"
      ],
      [
        12,
        31,
        "secure-stock",
        "pack4:057"
      ],
      [
        39,
        24,
        "inspection-table",
        "pack4:059"
      ],
      [
        25,
        25,
        "transfer-bench",
        "pack4:058"
      ]
    ],
    "decor": [
      [
        21,
        9,
        "unlit-lantern"
      ],
      [
        6,
        34,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Wide shaded gem gallery",
        "uses": [
          "sales-floor",
          "service-counter",
          "jewelry-display"
        ],
        "bounds": {
          "x0": 4,
          "x1": 43,
          "z0": 3,
          "z1": 13
        },
        "target": [
          23,
          8
        ]
      },
      {
        "name": "West guarded workshop",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 4,
          "x1": 14,
          "z0": 15,
          "z1": 26
        },
        "target": [
          9,
          19
        ]
      },
      {
        "name": "Separate rear vault",
        "uses": [
          "secure-storage"
        ],
        "bounds": {
          "x0": 4,
          "x1": 14,
          "z0": 28,
          "z1": 36
        },
        "target": [
          9,
          32
        ]
      },
      {
        "name": "East appraisal hall",
        "uses": [
          "appraisal"
        ],
        "bounds": {
          "x0": 34,
          "x1": 43,
          "z0": 15,
          "z1": 31
        },
        "target": [
          37,
          25
        ]
      },
      {
        "name": "Covered transfer gallery",
        "uses": [
          "stock-transfer"
        ],
        "bounds": {
          "x0": 16,
          "x1": 32,
          "z0": 20,
          "z1": 27
        },
        "target": [
          25,
          22
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double front doorway"
      ],
      [
        "sales-floor",
        "secure-workroom",
        "west screened entry"
      ],
      [
        "secure-workroom",
        "secure-storage",
        "rear vault doorway"
      ],
      [
        "sales-floor",
        "appraisal",
        "east screened entry"
      ],
      [
        "secure-workroom",
        "stock-transfer",
        "cross gallery"
      ],
      [
        "stock-transfer",
        "appraisal",
        "east gallery doorway"
      ]
    ],
    "signature": "Wide front gallery and unequal rear arms enclosing two open exterior recesses; separate guarded vault and covered transfer bridge."
  },
  {
    "category": "bookshop",
    "biome": "snow",
    "size": "medium",
    "variation": 2,
    "title": "Rimeleaf Longwinter Scriptorium",
    "extents": {
      "x": 43,
      "y": 10,
      "z": 53
    },
    "parts": [
      [
        15,
        2,
        28,
        13
      ],
      [
        5,
        14,
        37,
        25
      ],
      [
        16,
        26,
        27,
        39
      ],
      [
        3,
        40,
        35,
        49
      ],
      [
        16,
        13,
        27,
        14
      ],
      [
        16,
        39,
        27,
        40
      ]
    ],
    "partitions": [
      [
        "z",
        13,
        16,
        27,
        [
          21,
          22
        ]
      ],
      [
        "z",
        25,
        16,
        27,
        [
          21,
          22
        ]
      ],
      [
        "z",
        39,
        16,
        27,
        [
          21,
          22
        ]
      ],
      [
        "x",
        13,
        15,
        24,
        [
          19,
          20
        ]
      ],
      [
        "x",
        29,
        15,
        24,
        [
          19,
          20
        ]
      ]
    ],
    "entry": [
      [
        21,
        2
      ],
      [
        22,
        2
      ]
    ],
    "windows": [
      [
        16,
        2
      ],
      [
        27,
        2
      ],
      [
        15,
        8
      ],
      [
        28,
        9
      ],
      [
        5,
        18
      ],
      [
        37,
        18
      ],
      [
        8,
        25
      ],
      [
        34,
        25
      ],
      [
        16,
        31
      ],
      [
        27,
        34
      ],
      [
        3,
        44
      ],
      [
        35,
        44
      ],
      [
        10,
        49
      ],
      [
        28,
        49
      ]
    ],
    "posts": [
      [
        18,
        6
      ],
      [
        25,
        10
      ],
      [
        9,
        17
      ],
      [
        33,
        22
      ],
      [
        18,
        29
      ],
      [
        25,
        35
      ],
      [
        8,
        44
      ],
      [
        30,
        45
      ]
    ],
    "ridge": [
      [
        21,
        4,
        21,
        11
      ],
      [
        8,
        20,
        34,
        20
      ],
      [
        21,
        28,
        21,
        37
      ],
      [
        6,
        45,
        33,
        45
      ]
    ],
    "fixtures": [
      [
        18,
        9,
        "service-counter",
        "pack5:086"
      ],
      [
        8,
        21,
        "bookshelf",
        "pack5:087"
      ],
      [
        10,
        23,
        "bookshelf",
        "pack5:087"
      ],
      [
        32,
        17,
        "reading-bench",
        "pack4:058"
      ],
      [
        32,
        23,
        "reading-table",
        "pack4:059"
      ],
      [
        19,
        32,
        "archive-shelf",
        "pack5:087"
      ],
      [
        9,
        46,
        "copying-table",
        "pack4:059"
      ],
      [
        28,
        43,
        "archive-stock",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        24,
        8,
        "unlit-lantern"
      ],
      [
        24,
        46,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Snow vestibule and counter",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 16,
          "x1": 27,
          "z0": 3,
          "z1": 12
        },
        "target": [
          21,
          8
        ]
      },
      {
        "name": "West book stacks",
        "uses": [
          "bookshelves"
        ],
        "bounds": {
          "x0": 6,
          "x1": 12,
          "z0": 15,
          "z1": 24
        },
        "target": [
          9,
          19
        ]
      },
      {
        "name": "East reading wing",
        "uses": [
          "reading-area"
        ],
        "bounds": {
          "x0": 30,
          "x1": 36,
          "z0": 15,
          "z1": 24
        },
        "target": [
          34,
          20
        ]
      },
      {
        "name": "Long enclosed archive neck",
        "uses": [
          "archive"
        ],
        "bounds": {
          "x0": 17,
          "x1": 26,
          "z0": 26,
          "z1": 38
        },
        "target": [
          22,
          33
        ]
      },
      {
        "name": "Rear copying and study hall",
        "uses": [
          "copying"
        ],
        "bounds": {
          "x0": 4,
          "x1": 34,
          "z0": 41,
          "z1": 48
        },
        "target": [
          22,
          45
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "front twin door"
      ],
      [
        "sales-floor",
        "bookshelves",
        "west aisle doorway"
      ],
      [
        "sales-floor",
        "reading-area",
        "east aisle doorway"
      ],
      [
        "sales-floor",
        "archive",
        "central double doorway"
      ],
      [
        "archive",
        "copying",
        "rear double doorway"
      ]
    ],
    "signature": "Longitudinal narrow winter vestibule and archive neck separating two transverse halls, unequal east-west wing geometry and sheltered study annex."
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
 const roof=s.biome==='snow'?'pack3:025':'pack3:023';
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
export function getBuilderASession03(){return SPECS.map(build);}
