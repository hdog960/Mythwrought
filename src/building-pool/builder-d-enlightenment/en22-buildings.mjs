// EN22 isolated original Roadmap 2A commercial architecture, unchanged EN21 full-deck compiler.
const SPECS=[
  {
    "category": "magic-shop",
    "biome": "temperate",
    "size": "small",
    "variation": 4,
    "title": "Starling Rune-Lantern Curios",
    "extents": {
      "x": 43,
      "y": 10,
      "z": 43
    },
    "parts": [
      [
        4,
        4,
        20,
        15
      ],
      [
        16,
        15,
        20,
        29
      ],
      [
        20,
        21,
        35,
        29
      ],
      [
        26,
        29,
        35,
        37
      ]
    ],
    "partitions": [
      [
        "z",
        15,
        16,
        20,
        [
          17,
          18
        ]
      ],
      [
        "x",
        20,
        21,
        29,
        [
          24,
          25
        ]
      ],
      [
        "z",
        29,
        26,
        35,
        [
          30,
          31
        ]
      ]
    ],
    "entry": [
      [
        10,
        4
      ],
      [
        11,
        4
      ]
    ],
    "posts": [
      [
        7,
        8
      ],
      [
        17,
        11
      ],
      [
        18,
        19
      ],
      [
        24,
        23
      ],
      [
        32,
        26
      ],
      [
        29,
        33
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
        18,
        6,
        "arcane-display",
        "pack5:087"
      ],
      [
        6,
        13,
        "arcane-display",
        "pack5:087"
      ],
      [
        18,
        27,
        "scroll-bench",
        "pack4:058"
      ],
      [
        22,
        27,
        "arcane-display",
        "pack5:087"
      ],
      [
        33,
        23,
        "study-table",
        "pack4:059"
      ],
      [
        28,
        35,
        "storage",
        "pack4:057"
      ],
      [
        33,
        35,
        "sealed-storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        14,
        6,
        "unlit-lantern"
      ],
      [
        17,
        23,
        "unlit-lantern"
      ],
      [
        29,
        27,
        "unlit-lantern"
      ],
      [
        33,
        32,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Starling sales chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 5,
          "z0": 5,
          "x1": 19,
          "z1": 14
        },
        "target": [
          12,
          10
        ]
      },
      {
        "name": "Narrow rune passage",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 17,
          "z0": 16,
          "x1": 19,
          "z1": 28
        },
        "target": [
          17,
          20
        ]
      },
      {
        "name": "East arcane gallery",
        "uses": [
          "arcane-display"
        ],
        "bounds": {
          "x0": 21,
          "z0": 22,
          "x1": 34,
          "z1": 28
        },
        "target": [
          28,
          25
        ]
      },
      {
        "name": "Rear reliquary",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 27,
          "z0": 30,
          "x1": 34,
          "z1": 36
        },
        "target": [
          31,
          33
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
        "arcane-display",
        "double portal"
      ],
      [
        "arcane-display",
        "storage",
        "double portal"
      ]
    ],
    "signature": "An L-shaped curios shop with a narrow offset rune passage, a broad low display gallery and a private rear reliquary; all displays are inert source fixtures.",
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
        7,
        4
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
        4
      ],
      [
        20,
        7
      ],
      [
        20,
        12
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
        16,
        27
      ],
      [
        17,
        29
      ],
      [
        20,
        17
      ],
      [
        22,
        21
      ],
      [
        22,
        29
      ],
      [
        27,
        21
      ],
      [
        32,
        21
      ],
      [
        35,
        22
      ],
      [
        35,
        27
      ],
      [
        26,
        32
      ],
      [
        27,
        37
      ],
      [
        32,
        37
      ],
      [
        35,
        32
      ]
    ]
  },
  {
    "category": "potion-shop",
    "biome": "desert",
    "size": "medium",
    "variation": 2,
    "title": "Amberstill Twin-Arc Alchemy House",
    "extents": {
      "x": 64,
      "y": 10,
      "z": 59
    },
    "parts": [
      [
        8,
        5,
        30,
        17
      ],
      [
        8,
        17,
        19,
        38
      ],
      [
        19,
        28,
        39,
        38
      ],
      [
        39,
        12,
        54,
        38
      ],
      [
        27,
        38,
        45,
        50
      ]
    ],
    "partitions": [
      [
        "z",
        17,
        8,
        19,
        [
          13,
          14
        ]
      ],
      [
        "x",
        19,
        28,
        38,
        [
          32,
          33
        ]
      ],
      [
        "x",
        39,
        28,
        38,
        [
          32,
          33
        ]
      ],
      [
        "z",
        38,
        27,
        39,
        [
          32,
          33
        ]
      ]
    ],
    "entry": [
      [
        17,
        5
      ],
      [
        18,
        5
      ]
    ],
    "posts": [
      [
        12,
        9
      ],
      [
        25,
        10
      ],
      [
        13,
        22
      ],
      [
        15,
        33
      ],
      [
        24,
        31
      ],
      [
        31,
        35
      ],
      [
        35,
        31
      ],
      [
        43,
        16
      ],
      [
        50,
        20
      ],
      [
        44,
        29
      ],
      [
        50,
        33
      ],
      [
        31,
        43
      ],
      [
        41,
        46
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
        28,
        7,
        "potion-display",
        "pack5:087"
      ],
      [
        10,
        15,
        "potion-display",
        "pack5:087"
      ],
      [
        10,
        19,
        "storage",
        "pack4:057"
      ],
      [
        17,
        36,
        "storage",
        "pack4:057"
      ],
      [
        21,
        30,
        "workbench",
        "pack4:059"
      ],
      [
        36,
        36,
        "storage",
        "pack4:057"
      ],
      [
        41,
        14,
        "alchemy-workspace",
        "pack4:059"
      ],
      [
        52,
        14,
        "alchemy-workspace",
        "pack4:059"
      ],
      [
        52,
        36,
        "storage",
        "pack4:057"
      ],
      [
        29,
        40,
        "sealed-storage",
        "pack4:057"
      ],
      [
        43,
        48,
        "storage",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        24,
        7,
        "unlit-lantern"
      ],
      [
        11,
        29,
        "unlit-lantern"
      ],
      [
        27,
        36,
        "unlit-lantern"
      ],
      [
        47,
        24,
        "unlit-lantern"
      ],
      [
        37,
        46,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Amber sales chamber",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 9,
          "z0": 6,
          "x1": 29,
          "z1": 16
        },
        "target": [
          19,
          12
        ]
      },
      {
        "name": "West ingredient gallery",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 9,
          "z0": 18,
          "x1": 18,
          "z1": 37
        },
        "target": [
          14,
          27
        ]
      },
      {
        "name": "Covered apothecary passage",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 20,
          "z0": 29,
          "x1": 38,
          "z1": 37
        },
        "target": [
          29,
          33
        ]
      },
      {
        "name": "East distilling studio",
        "uses": [
          "alchemy-workspace"
        ],
        "bounds": {
          "x0": 40,
          "z0": 13,
          "x1": 53,
          "z1": 37
        },
        "target": [
          47,
          27
        ]
      },
      {
        "name": "Rear sealed supply chamber",
        "uses": [
          "storage"
        ],
        "bounds": {
          "x0": 28,
          "z0": 39,
          "x1": 44,
          "z1": 49
        },
        "target": [
          36,
          44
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
        "storage",
        "west portal"
      ],
      [
        "storage",
        "public-circulation",
        "double portal"
      ],
      [
        "public-circulation",
        "alchemy-workspace",
        "east portal"
      ],
      [
        "public-circulation",
        "storage",
        "rear portal"
      ]
    ],
    "signature": "An asymmetric desert apothecary with a broad arrival chamber, narrow ingredient gallery and deep eastern alchemy wing connected to a secure rear store by a transverse covered corridor.",
    "windows": [
      [
        8,
        7
      ],
      [
        8,
        12
      ],
      [
        8,
        17
      ],
      [
        12,
        5
      ],
      [
        22,
        5
      ],
      [
        22,
        17
      ],
      [
        27,
        5
      ],
      [
        27,
        17
      ],
      [
        30,
        7
      ],
      [
        30,
        12
      ],
      [
        8,
        22
      ],
      [
        8,
        27
      ],
      [
        8,
        32
      ],
      [
        8,
        37
      ],
      [
        12,
        38
      ],
      [
        17,
        38
      ],
      [
        19,
        22
      ],
      [
        19,
        27
      ],
      [
        22,
        28
      ],
      [
        22,
        38
      ],
      [
        27,
        28
      ],
      [
        32,
        28
      ],
      [
        37,
        28
      ],
      [
        39,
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
        12
      ],
      [
        47,
        12
      ],
      [
        47,
        38
      ],
      [
        52,
        12
      ],
      [
        52,
        38
      ],
      [
        54,
        17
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
        54,
        37
      ],
      [
        27,
        42
      ],
      [
        27,
        47
      ],
      [
        32,
        50
      ],
      [
        37,
        50
      ],
      [
        42,
        50
      ],
      [
        45,
        42
      ],
      [
        45,
        47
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










export function getEn22Buildings(){return SPECS.map(build);}
