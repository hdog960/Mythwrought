// EN04 distinct original theater plans, reuse D EN03 source-only compiler unchanged.
const SPECS=[
  {
    "category": "theater",
    "biome": "temperate",
    "size": "medium",
    "variation": 3,
    "title": "Willowcross Riverpageant Hall",
    "extents": {
      "x": 55,
      "y": 10,
      "z": 45
    },
    "parts": [
      [
        2,
        2,
        19,
        15
      ],
      [
        16,
        10,
        32,
        21
      ],
      [
        28,
        18,
        50,
        33
      ],
      [
        13,
        26,
        30,
        41
      ],
      [
        24,
        21,
        32,
        27
      ]
    ],
    "partitions": [
      [
        "x",
        19,
        10,
        15,
        [
          12,
          13
        ]
      ],
      [
        "x",
        28,
        18,
        21,
        [
          19,
          20
        ]
      ],
      [
        "z",
        26,
        24,
        30,
        [
          26,
          27
        ]
      ]
    ],
    "entry": [
      [
        10,
        2
      ],
      [
        11,
        2
      ]
    ],
    "windows": [
      [
        5,
        2
      ],
      [
        16,
        2
      ],
      [
        2,
        6
      ],
      [
        2,
        12
      ],
      [
        8,
        15
      ],
      [
        32,
        13
      ],
      [
        20,
        21
      ],
      [
        36,
        18
      ],
      [
        46,
        18
      ],
      [
        50,
        23
      ],
      [
        50,
        30
      ],
      [
        42,
        33
      ],
      [
        13,
        31
      ],
      [
        13,
        38
      ],
      [
        20,
        41
      ],
      [
        28,
        41
      ]
    ],
    "posts": [
      [
        5,
        5
      ],
      [
        16,
        7
      ],
      [
        7,
        12
      ],
      [
        23,
        13
      ],
      [
        23,
        18
      ],
      [
        35,
        22
      ],
      [
        47,
        28
      ],
      [
        39,
        29
      ],
      [
        17,
        31
      ],
      [
        28,
        38
      ]
    ],
    "ridge": [
      [
        5,
        8,
        16,
        8
      ],
      [
        23,
        12,
        23,
        19
      ],
      [
        31,
        25,
        47,
        25
      ],
      [
        17,
        36,
        28,
        36
      ]
    ],
    "fixtures": [
      [
        7,
        6,
        "ticket-table",
        "pack4:059"
      ],
      [
        13,
        10,
        "waiting-bench",
        "pack4:058"
      ],
      [
        22,
        15,
        "audience-bench",
        "pack4:058"
      ],
      [
        34,
        24,
        "audience-bench",
        "pack4:058"
      ],
      [
        46,
        25,
        "stage-prop-table",
        "pack4:059"
      ],
      [
        19,
        29,
        "costume-stock",
        "pack4:057"
      ],
      [
        23,
        38,
        "scenery-table",
        "pack4:059"
      ]
    ],
    "decor": [
      [
        12,
        5,
        "unlit-lantern"
      ],
      [
        45,
        30,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "River arrival pavilion",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 3,
          "x1": 18,
          "z0": 3,
          "z1": 14
        },
        "target": [
          10,
          8
        ]
      },
      {
        "name": "Offset audience gallery",
        "uses": [
          "audience-area"
        ],
        "bounds": {
          "x0": 20,
          "x1": 27,
          "z0": 11,
          "z1": 20
        },
        "target": [
          24,
          16
        ]
      },
      {
        "name": "East pageant stage",
        "uses": [
          "stage"
        ],
        "bounds": {
          "x0": 29,
          "x1": 49,
          "z0": 19,
          "z1": 32
        },
        "target": [
          40,
          25
        ]
      },
      {
        "name": "Lower costume and scenery hall",
        "uses": [
          "backstage"
        ],
        "bounds": {
          "x0": 14,
          "x1": 29,
          "z0": 27,
          "z1": 40
        },
        "target": [
          20,
          35
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "front twin doorway"
      ],
      [
        "public-circulation",
        "audience-area",
        "east partition doorway"
      ],
      [
        "audience-area",
        "stage",
        "stage gallery doorway"
      ],
      [
        "stage",
        "backstage",
        "south scenery doorway"
      ]
    ],
    "signature": "Diagonal sequence of three offset halls and a counterbalanced rear scenery wing, with two open exterior recesses and individually supported roof ridges."
  },
  {
    "category": "theater",
    "biome": "mountain",
    "size": "medium",
    "variation": 3,
    "title": "Graniteecho Three-Crown Amphitheater",
    "extents": {
      "x": 48,
      "y": 11,
      "z": 55
    },
    "parts": [
      [
        17,
        2,
        29,
        14
      ],
      [
        4,
        11,
        18,
        31
      ],
      [
        28,
        11,
        42,
        27
      ],
      [
        14,
        23,
        33,
        37
      ],
      [
        18,
        37,
        29,
        51
      ]
    ],
    "partitions": [
      [
        "x",
        18,
        11,
        14,
        [
          12,
          13
        ]
      ],
      [
        "x",
        28,
        11,
        14,
        [
          12,
          13
        ]
      ],
      [
        "z",
        37,
        18,
        29,
        [
          23,
          24
        ]
      ]
    ],
    "entry": [
      [
        22,
        2
      ],
      [
        23,
        2
      ]
    ],
    "windows": [
      [
        19,
        2
      ],
      [
        27,
        2
      ],
      [
        17,
        6
      ],
      [
        29,
        7
      ],
      [
        4,
        15
      ],
      [
        4,
        24
      ],
      [
        9,
        31
      ],
      [
        42,
        15
      ],
      [
        42,
        23
      ],
      [
        36,
        27
      ],
      [
        14,
        34
      ],
      [
        33,
        32
      ],
      [
        18,
        43
      ],
      [
        29,
        46
      ],
      [
        21,
        51
      ],
      [
        26,
        51
      ]
    ],
    "posts": [
      [
        19,
        6
      ],
      [
        27,
        9
      ],
      [
        8,
        15
      ],
      [
        14,
        25
      ],
      [
        32,
        15
      ],
      [
        39,
        23
      ],
      [
        18,
        29
      ],
      [
        29,
        34
      ],
      [
        21,
        41
      ],
      [
        26,
        47
      ]
    ],
    "ridge": [
      [
        23,
        4,
        23,
        10
      ],
      [
        8,
        18,
        8,
        28
      ],
      [
        34,
        14,
        34,
        24
      ],
      [
        16,
        32,
        30,
        32
      ],
      [
        23,
        40,
        23,
        49
      ]
    ],
    "fixtures": [
      [
        20,
        8,
        "ticket-table",
        "pack4:059"
      ],
      [
        7,
        20,
        "audience-bench",
        "pack4:058"
      ],
      [
        12,
        22,
        "audience-bench",
        "pack4:058"
      ],
      [
        32,
        19,
        "rehearsal-table",
        "pack4:059"
      ],
      [
        25,
        28,
        "stage-table",
        "pack4:059"
      ],
      [
        20,
        45,
        "scenery-storage",
        "pack4:057"
      ],
      [
        27,
        49,
        "costume-stock",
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
        25,
        33,
        "unlit-lantern"
      ]
    ],
    "rooms": [
      {
        "name": "Highpass entry gallery",
        "uses": [
          "public-circulation"
        ],
        "bounds": {
          "x0": 18,
          "x1": 28,
          "z0": 3,
          "z1": 13
        },
        "target": [
          23,
          8
        ]
      },
      {
        "name": "West echo audience hall",
        "uses": [
          "audience-area"
        ],
        "bounds": {
          "x0": 5,
          "x1": 17,
          "z0": 12,
          "z1": 30
        },
        "target": [
          11,
          19
        ]
      },
      {
        "name": "East music rehearsal chamber",
        "uses": [
          "rehearsal"
        ],
        "bounds": {
          "x0": 29,
          "x1": 41,
          "z0": 12,
          "z1": 26
        },
        "target": [
          35,
          20
        ]
      },
      {
        "name": "Central crown stage",
        "uses": [
          "stage"
        ],
        "bounds": {
          "x0": 19,
          "x1": 27,
          "z0": 24,
          "z1": 36
        },
        "target": [
          23,
          31
        ]
      },
      {
        "name": "Deep sheltered backstage",
        "uses": [
          "backstage"
        ],
        "bounds": {
          "x0": 19,
          "x1": 28,
          "z0": 38,
          "z1": 50
        },
        "target": [
          24,
          44
        ]
      }
    ],
    "links": [
      [
        "exterior",
        "public-circulation",
        "front twin doorway"
      ],
      [
        "public-circulation",
        "audience-area",
        "west double doorway"
      ],
      [
        "public-circulation",
        "rehearsal",
        "east double doorway"
      ],
      [
        "audience-area",
        "stage",
        "west covered gallery"
      ],
      [
        "rehearsal",
        "stage",
        "east covered gallery"
      ],
      [
        "stage",
        "backstage",
        "rear twin doorway"
      ]
    ],
    "signature": "Three-pronged enclosed highland hall, broad western audience chamber, east rehearsal chamber, central stage and elongated sheltered scenery tail."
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


export function getEn04Theaters(){return SPECS.map(build);}
