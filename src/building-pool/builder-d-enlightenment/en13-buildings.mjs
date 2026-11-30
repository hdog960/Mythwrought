// EN13 independent original designs using the unchanged EN12 full-deck compiler.
const SPECS=[
  {
    "category": "market-square",
    "biome": "desert",
    "size": "small",
    "variation": 3,
    "title": "Amberstep Switchback Bazaar",
    "extents": {
      "x": 38,
      "y": 10,
      "z": 36
    },
    "parts": [
      [
        3,
        3,
        16,
        12
      ],
      [
        11,
        12,
        21,
        22
      ],
      [
        18,
        22,
        33,
        31
      ],
      [
        27,
        13,
        33,
        22
      ]
    ],
    "partitions": [
      [
        "z",
        12,
        11,
        16,
        [
          13,
          14
        ]
      ],
      [
        "z",
        22,
        18,
        21,
        [
          19,
          20
        ]
      ],
      [
        "z",
        22,
        27,
        33,
        [
          29,
          30
        ]
      ]
    ],
    "entry": [
      [
        8,
        3
      ],
      [
        9,
        3
      ]
    ],
    "windows": [
      [
        5,
        3
      ],
      [
        13,
        3
      ],
      [
        3,
        7
      ],
      [
        3,
        10
      ],
      [
        16,
        7
      ],
      [
        6,
        12
      ],
      [
        11,
        17
      ],
      [
        21,
        16
      ],
      [
        21,
        20
      ],
      [
        18,
        26
      ],
      [
        22,
        31
      ],
      [
        30,
        31
      ],
      [
        33,
        25
      ],
      [
        33,
        16
      ],
      [
        27,
        17
      ],
      [
        30,
        13
      ]
    ],
    "posts": [
      [
        6,
        6
      ],
      [
        12,
        8
      ],
      [
        15,
        17
      ],
      [
        19,
        19
      ],
      [
        22,
        25
      ],
      [
        29,
        27
      ],
      [
        30,
        16
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        7,
        9,
        "vendor-counter",
        "pack5:086"
      ],
      [
        13,
        5,
        "vendor-display",
        "pack5:087"
      ],
      [
        13,
        20,
        "vendor-table",
        "pack4:059"
      ],
      [
        25,
        27,
        "vendor-counter",
        "pack5:086"
      ],
      [
        31,
        18,
        "records",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        10,
        6,
        "unlit-lantern"
      ],
      [
        23,
        29,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Front saffron exchange",
        "uses": [
          "square",
          "public-circulation",
          "vendor-stalls"
        ],
        "bounds": {
          "x0": 4,
          "z0": 4,
          "x1": 15,
          "z1": 11
        },
        "target": [
          10,
          8
        ]
      },
      {
        "name": "Offset weighing gallery",
        "uses": [
          "weighing"
        ],
        "bounds": {
          "x0": 12,
          "z0": 13,
          "x1": 20,
          "z1": 21
        },
        "target": [
          16,
          19
        ]
      },
      {
        "name": "Rear spice arcade",
        "uses": [
          "exchange"
        ],
        "bounds": {
          "x0": 19,
          "z0": 23,
          "x1": 32,
          "z1": 30
        },
        "target": [
          27,
          25
        ]
      },
      {
        "name": "Northern return pavilion",
        "uses": [
          "records"
        ],
        "bounds": {
          "x0": 28,
          "z0": 14,
          "x1": 32,
          "z1": 21
        },
        "target": [
          29,
          18
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "double entry"
      ],
      [
        "public-circulation",
        "weighing",
        "double portal"
      ],
      [
        "weighing",
        "exchange",
        "double portal"
      ],
      [
        "exchange",
        "records",
        "double portal"
      ]
    ],
    "signature": "Three offset covered market rooms and a short return pavilion form an angular switchback around two open courtyards, with physically separated trading stations."
  },
  {
    "category": "jeweler",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Graniteprism Four-Arm Gem Conservatory",
    "extents": {
      "x": 58,
      "y": 10,
      "z": 49
    },
    "parts": [
      [
        20,
        3,
        31,
        43
      ],
      [
        3,
        9,
        20,
        20
      ],
      [
        31,
        24,
        52,
        38
      ],
      [
        9,
        35,
        20,
        43
      ]
    ],
    "partitions": [
      [
        "x",
        20,
        9,
        20,
        [
          14,
          15
        ]
      ],
      [
        "z",
        22,
        20,
        31,
        [
          25,
          26
        ]
      ],
      [
        "x",
        31,
        24,
        38,
        [
          29,
          30
        ]
      ],
      [
        "x",
        20,
        35,
        43,
        [
          38,
          39
        ]
      ]
    ],
    "entry": [
      [
        25,
        3
      ],
      [
        26,
        3
      ]
    ],
    "windows": [
      [
        22,
        3
      ],
      [
        29,
        3
      ],
      [
        20,
        5
      ],
      [
        31,
        8
      ],
      [
        5,
        9
      ],
      [
        14,
        9
      ],
      [
        3,
        13
      ],
      [
        3,
        17
      ],
      [
        8,
        20
      ],
      [
        15,
        20
      ],
      [
        20,
        25
      ],
      [
        20,
        30
      ],
      [
        31,
        19
      ],
      [
        35,
        24
      ],
      [
        45,
        24
      ],
      [
        52,
        28
      ],
      [
        52,
        34
      ],
      [
        36,
        38
      ],
      [
        45,
        38
      ],
      [
        9,
        38
      ],
      [
        12,
        35
      ],
      [
        9,
        41
      ],
      [
        15,
        43
      ],
      [
        26,
        43
      ]
    ],
    "posts": [
      [
        23,
        7
      ],
      [
        28,
        13
      ],
      [
        23,
        18
      ],
      [
        8,
        12
      ],
      [
        15,
        16
      ],
      [
        23,
        26
      ],
      [
        28,
        35
      ],
      [
        36,
        28
      ],
      [
        43,
        33
      ],
      [
        48,
        27
      ],
      [
        12,
        38
      ]
    ],
    "ridge": [],
    "fixtures": [
      [
        23,
        10,
        "service-counter",
        "pack5:086"
      ],
      [
        28,
        16,
        "gem-display",
        "pack5:087"
      ],
      [
        7,
        15,
        "gem-display",
        "pack5:087"
      ],
      [
        17,
        12,
        "display-table",
        "pack4:059"
      ],
      [
        24,
        29,
        "work-table",
        "pack4:059"
      ],
      [
        40,
        28,
        "secure-workbench",
        "pack4:059"
      ],
      [
        47,
        35,
        "gem-cabinet",
        "pack5:087"
      ],
      [
        15,
        40,
        "inventory",
        "pack4:057"
      ]
    ],
    "decor": [
      [
        25,
        8,
        "unlit-lantern"
      ],
      [
        39,
        35,
        "unlit-lantern"
      ],
      [
        11,
        40,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Long prism showroom",
        "uses": [
          "sales-floor",
          "service-counter"
        ],
        "bounds": {
          "x0": 21,
          "z0": 4,
          "x1": 30,
          "z1": 21
        },
        "target": [
          26,
          11
        ]
      },
      {
        "name": "Western gem gallery",
        "uses": [
          "jewelry-display"
        ],
        "bounds": {
          "x0": 4,
          "z0": 10,
          "x1": 19,
          "z1": 19
        },
        "target": [
          11,
          15
        ]
      },
      {
        "name": "Central sorting spine",
        "uses": [
          "sorting"
        ],
        "bounds": {
          "x0": 21,
          "z0": 23,
          "x1": 30,
          "z1": 42
        },
        "target": [
          26,
          32
        ]
      },
      {
        "name": "East lapidary workshop",
        "uses": [
          "secure-workroom"
        ],
        "bounds": {
          "x0": 32,
          "z0": 25,
          "x1": 51,
          "z1": 37
        },
        "target": [
          44,
          30
        ]
      },
      {
        "name": "Southwest inventory wing",
        "uses": [
          "stockroom"
        ],
        "bounds": {
          "x0": 10,
          "z0": 36,
          "x1": 19,
          "z1": 42
        },
        "target": [
          16,
          38
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "sales-floor",
        "double entry"
      ],
      [
        "sales-floor",
        "jewelry-display",
        "west double portal"
      ],
      [
        "sales-floor",
        "sorting",
        "south double portal"
      ],
      [
        "sorting",
        "secure-workroom",
        "east double portal"
      ],
      [
        "sorting",
        "stockroom",
        "west double portal"
      ]
    ],
    "signature": "Long north-south prism spine with a high west showroom, broad east lapidary wing and compact southwest vault; alternating branch heights in plan leave deep opposing exterior recesses."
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










export function getEn13Buildings(){return SPECS.map(build);}
